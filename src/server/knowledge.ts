import { and, eq, inArray, sql } from "drizzle-orm";
import type { Language } from "@/core/catalog";
import { chunkSection, parseCard, type KbSection } from "@/core/kb";
import type { CardSet } from "@/core/safety";
import { FILLER_WORDS, fold } from "@/core/text";
import { db } from "@/db/client";
import { advisorCache, kbChunks, kbSections } from "@/db/schema";
import { embed, embeddingsEnabled } from "./embeddings";
import { guarded } from "./breaker";
import { env } from "./env";

const EMBED_BATCH = 32;
const RRF_K = 60;
const CANDIDATES = 20;
/** Below this, a passage without a word in common has nothing to do with the question. */
const MIN_SIMILARITY = 0.45;

/** Read on every request, so that an edit in the admin area applies at once. */
export async function loadCards(): Promise<Record<string, CardSet>> {
  const rows = await db().select().from(kbSections).where(eq(kbSections.kind, "card"));
  const cards: Record<string, CardSet> = {};
  for (const row of rows) (cards[row.slug] ??= {})[row.lang] = parseCard(row);
  return cards;
}

type StoredSection = KbSection & { id: number };
type Indexed = { chunks: number; embedded: boolean };
type Transaction = Parameters<Parameters<ReturnType<typeof db>["transaction"]>[0]>[0];

/** Computes the vectors before anything is written, because that is the slow part. */
async function preparePassages(sections: KbSection[]) {
  const rows = sections.flatMap((section, index) =>
    chunkSection(section).map((chunk) => ({ ...chunk, index, folded: fold(chunk.content) })),
  );
  const vectors: number[][] = [];
  if (embeddingsEnabled()) {
    try {
      for (let i = 0; i < rows.length; i += EMBED_BATCH)
        vectors.push(
          ...(await embed(
            rows.slice(i, i + EMBED_BATCH).map((r) => r.content),
            "passage",
          )),
        );
    } catch (error) {
      // Keyword search keeps working without vectors.
      console.warn("Indexing without embeddings:", (error as Error).message);
    }
  }
  return { rows, vectors, embedded: rows.length > 0 && vectors.length === rows.length };
}

async function writePassages(
  tx: Transaction,
  ids: number[],
  { rows, vectors, embedded }: Awaited<ReturnType<typeof preparePassages>>,
): Promise<Indexed> {
  await tx.delete(kbChunks).where(inArray(kbChunks.sectionId, ids));
  if (rows.length > 0)
    await tx.insert(kbChunks).values(
      rows.map(({ index, ...row }, i) => ({
        ...row,
        sectionId: ids[index]!,
        embedding: embedded ? vectors[i] : null,
        embeddingModel: embedded ? env().EMBEDDING_MODEL : null,
      })),
    );
  await tx.delete(advisorCache);
  return { chunks: rows.length, embedded };
}

export async function indexSections(sections: StoredSection[]): Promise<Indexed> {
  const prepared = await preparePassages(sections);
  return db().transaction((tx) =>
    writePassages(
      tx,
      sections.map((s) => s.id),
      prepared,
    ),
  );
}

/** The new text, its passages and the empty answer cache appear at the same moment. */
export async function saveSection(section: StoredSection, body: string): Promise<Indexed> {
  const prepared = await preparePassages([{ ...section, body }]);
  return db().transaction(async (tx) => {
    await tx
      .update(kbSections)
      .set({ body, updatedAt: new Date() })
      .where(eq(kbSections.id, section.id));
    return writePassages(tx, [section.id], prepared);
  });
}

export async function replaceKnowledge(sections: KbSection[]): Promise<Indexed> {
  const prepared = await preparePassages(sections);
  return db().transaction(async (tx) => {
    await tx.delete(kbSections);
    const inserted = await tx.insert(kbSections).values(sections).returning({ id: kbSections.id });
    return writePassages(
      tx,
      inserted.map((r) => r.id),
      prepared,
    );
  });
}

export type Passage = {
  id: number;
  slug: string;
  kind: KbSection["kind"];
  part: "profile" | "precautions" | "body";
  lang: Language;
  heading: string;
  content: string;
  score: number;
};
export type SearchMode = "keyword" | "vector" | "hybrid";
/** "degraded" means that vector search was expected and did not answer. */
export type SearchResult = { passages: Passage[]; degraded: boolean };

type Row = Omit<Passage, "score"> & Record<string, unknown>;

const columns = sql`c.id, s.slug, s.kind, c.part, s.lang, c.heading, c.content`;

async function keywordSearch(question: string, lang: Language): Promise<Row[]> {
  const words = [...new Set(fold(question).split(" "))].filter((t) => t.length > 1);
  const telling = words.filter((t) => !FILLER_WORDS.has(t));
  const terms = telling.length > 0 ? telling : words;
  if (terms.length === 0) return [];
  const tsquery = terms.join(" | ");
  return db().execute<Row>(sql`
    SELECT ${columns} FROM kb_chunks c JOIN kb_sections s ON s.id = c.section_id
    WHERE s.lang = ${lang}
      AND (to_tsvector('simple', c.folded) @@ to_tsquery('simple', ${tsquery})
        OR word_similarity(${terms.join(" ")}, c.folded) > ${MIN_SIMILARITY})
    ORDER BY ts_rank_cd(to_tsvector('simple', c.folded), to_tsquery('simple', ${tsquery}), 1) * 4
      + word_similarity(${fold(question)}, c.folded) DESC, c.id
    LIMIT ${CANDIDATES}`);
}

async function vectorSearch(question: string, lang: Language): Promise<Row[]> {
  const [vector] = await guarded("embeddings", () => embed([question], "query"));
  return db().execute<Row>(sql`
    SELECT ${columns} FROM kb_chunks c JOIN kb_sections s ON s.id = c.section_id
    WHERE s.lang = ${lang} AND c.embedding_model = ${env().EMBEDDING_MODEL}
    ORDER BY c.embedding <=> ${`[${vector!.join(",")}]`}::vector, c.id
    LIMIT ${CANDIDATES}`);
}

/** Reciprocal rank fusion of keyword and vector results. */
export function fuse<T extends { id: number }>(lists: T[][]): (T & { score: number })[] {
  const merged = new Map<number, T & { score: number }>();
  for (const list of lists)
    list.forEach((row, rank) => {
      const entry = merged.get(row.id) ?? { ...row, score: 0 };
      entry.score += 1 / (RRF_K + rank + 1);
      merged.set(row.id, entry);
    });
  return [...merged.values()].sort((a, b) => b.score - a.score || a.id - b.id);
}

export async function searchKnowledge(
  question: string,
  lang: Language,
  limit = 5,
  mode: SearchMode = "hybrid",
): Promise<SearchResult> {
  let degraded = false;
  const useVectors = mode !== "keyword" && embeddingsEnabled();
  const [keyword, vector] = await Promise.all([
    mode === "vector" ? [] : keywordSearch(question, lang),
    useVectors
      ? vectorSearch(question, lang).catch((error: unknown) => {
          if (mode === "vector") throw error;
          degraded = true;
          console.warn("Vector search unavailable:", (error as Error).message);
          return [];
        })
      : [],
  ]);
  return { passages: fuse([keyword, vector]).slice(0, limit), degraded };
}

export async function sectionsFor(slug: string, lang: Language) {
  return db()
    .select()
    .from(kbSections)
    .where(and(eq(kbSections.slug, slug), eq(kbSections.lang, lang)));
}
