import { CONCERNS, type Language } from "@/core/catalog";
import { detectLanguage } from "@/core/language";
import { asksPrice, findOutsideOils, sortReadOils } from "@/core/mentions";
import {
  assess,
  situationNotes,
  standingPrecautions,
  type Precaution,
  type Status,
} from "@/core/safety";
import {
  detectSituations,
  LASTING_SITUATIONS,
  SITUATIONS,
  type Situation,
} from "@/core/situations";
import type { Passage, SearchResult } from "../knowledge";
import { checkPicks, checkText, guideReason, type CatalogueContext, type Removal } from "./check";
import { MAX_PICKS, type AdvisorModel, type Draft, type Reading } from "./model";
import { joinNames, PHRASES, professionalAdvice } from "./phrases";

export type Source = { slug: string; lang: Language; heading: string; part: Passage["part"] };
export type AnswerProduct = {
  id: string;
  reason: string;
  status: Status;
  precautions: Precaution[];
};
export type Answer = {
  lang: Language;
  kind: "answer" | "warning" | "not-in-catalogue" | "off-topic" | "unknown";
  text: string;
  /** Precautions quoted word for word from the guide. */
  precautions: (Precaution & { productId?: string })[];
  products: AnswerProduct[];
  situations: Situation[];
  professional: string | null;
  sources: Source[];
  removed: Removal[];
  /** "model" when a language model wrote the text, "guide" when it is quoted. */
  writtenBy: "model" | "guide" | "rules";
  /** The model or the vector search did not answer: do not keep this answer. */
  degraded: boolean;
  timings: Record<string, number>;
};

export type StepId = "found" | "precaution" | "catalogue" | "answer";
export type Step =
  | { id: "found"; headings: string[] }
  | { id: "precaution"; situations: Situation[]; lines: string[] }
  /** Names, in the language of the answer. */
  | { id: "catalogue"; kept: string[]; removed: string[]; missing: string[] }
  | { id: "answer" };

export type AdvisorDeps = {
  context: CatalogueContext;
  /** General precautions of the guide, per language. */
  general: Record<Language, string[]>;
  prices: (id: string) => string;
  search: (question: string, lang: Language) => Promise<SearchResult>;
  model: AdvisorModel | null;
};
export type Question = {
  text: string;
  history?: string[];
  /** What earlier answers of this conversation already took into account. */
  situations?: Situation[];
  lang?: Language;
};

const LISTED_OILS = 8;

async function safeReading(deps: AdvisorDeps, question: Question): Promise<Reading | null> {
  if (!deps.model) return null;
  try {
    return await deps.model.read({ question: question.text, history: question.history ?? [] });
  } catch (error) {
    console.warn("Model unavailable, reading with the word lists:", (error as Error).message);
    return null;
  }
}

async function safeDraft(
  deps: AdvisorDeps,
  question: Question,
  lang: Language,
  passages: Passage[],
): Promise<Draft | null> {
  if (!deps.model) return null;
  try {
    return await deps.model.draft({
      question: question.text,
      history: question.history ?? [],
      lang,
      passages,
      products: [...deps.context.products.values()].map((p) => ({
        id: p.id,
        name: p.name[lang],
        goodFor: p.concerns.map((c) => CONCERNS[c].label.toLowerCase()).join(", "),
        prices: deps.prices(p.id),
      })),
    });
  } catch (error) {
    console.warn("Model unavailable, quoting the guide:", (error as Error).message);
    return null;
  }
}

/** Without a model: the oils the customer named, or the oils of the best passages. */
function picksFromPassages(
  passages: Passage[],
  mentioned: string[],
  context: CatalogueContext,
): Draft["products"] {
  const aboutOils = passages[0]?.kind === "card";
  const cards = aboutOils ? passages.filter((p) => p.kind === "card").map((p) => p.slug) : [];
  const ids = mentioned.length > 0 ? mentioned : cards;
  return [...new Set(ids)]
    .filter((id) => context.products.has(id))
    .slice(0, MAX_PICKS)
    .map((id) => ({ id, reason: "" }));
}

const sentenceCase = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function quotePassage(passage: Passage): string {
  const [, ...body] = passage.content.split("\n");
  return body
    .map((line) => line.replace(/^\s*(?:- |#+ )/, "").trim())
    .filter(Boolean)
    .join("\n");
}

/** In the fixed order. "Another allergy" adds nothing next to a known one. */
function withoutRepeats(list: Situation[]): Situation[] {
  const known = list.some((s) => s.endsWith("-allergy") && s !== "other-allergy");
  return SITUATIONS.filter((s) => list.includes(s) && !(known && s === "other-allergy"));
}

export async function answerQuestion(
  deps: AdvisorDeps,
  question: Question,
  onStep: (step: Step) => void = () => {},
): Promise<Answer> {
  const started = performance.now();
  const timings: Record<string, number> = {};
  const mark = (name: string, since: number) =>
    (timings[name] = Math.round(performance.now() - since));
  const { context } = deps;
  const history = question.history ?? [];
  const lang =
    question.lang ??
    detectLanguage(
      question.text,
      // "argan ?" has no language of its own: it keeps the one of the messages before it.
      history.reduce<Language>((before, text) => detectLanguage(text, before), "en"),
    );
  const say = PHRASES[lang];
  const nameOf = (id: string) =>
    say.oil(context.products.get(id)!.name[lang].replace(/ \(.*\)$/, ""));

  // Rules first: what the customer told us, now or earlier, and which oils they name.
  const detected = detectSituations([...history, question.text].join(" . "));
  // A pregnancy does not end after a few more questions.
  const lasting = (question.situations ?? []).filter((s) => LASTING_SITUATIONS.includes(s));
  let mentioned = context.findProducts(question.text);
  let missing = findOutsideOils(question.text, context.knownWords);

  const searching = performance.now();
  const [{ passages: found, degraded }, reading] = await Promise.all([
    deps.search(question.text, lang),
    safeReading(deps, question).finally(() => mark("reading", searching)),
  ]);
  // The model reads what no word list can foresee. It can add caution, never remove it.
  const situations = withoutRepeats([...detected, ...lasting, ...(reading?.situations ?? [])]);
  if (reading) {
    const read = sortReadOils(reading.oils, question.text, context.findProducts);
    mentioned = [...new Set([...mentioned, ...read.sold])];
    if (missing.length === 0) missing = read.missing;
  }
  if (mentioned.length === 0 && missing.length === 0 && history.length > 0 && situations.length > 0)
    // "And for me, is it fine?" refers to the oil named just before.
    mentioned = context.findProducts(history.at(-1)!);
  // An oil named by the customer always brings its own card, with its precautions.
  const own = found.filter((p) => mentioned.includes(p.slug));
  const passages = [...own, ...found.filter((p) => !own.includes(p))];
  mark("search", searching);
  const onlyMissing = missing.length > 0 && mentioned.length === 0;
  onStep({
    id: "found",
    headings: onlyMissing
      ? []
      : own.length === 0 && mentioned.length > 0
        ? mentioned.map((id) => sentenceCase(nameOf(id)))
        : (own.length ? own.slice(0, 2) : passages.slice(0, 4)).map((p) => p.heading),
  });

  const base = {
    lang,
    sources: [] as Source[],
    precautions: [],
    products: [],
    removed: [] as Removal[],
    degraded: degraded || (deps.model !== null && reading === null),
    timings,
  };
  const finish = (
    answer: Omit<Answer, keyof typeof base | "situations" | "professional"> & Partial<Answer>,
  ): Answer => {
    mark("total", started);
    onStep({ id: "answer" });
    return { ...base, situations, professional: null, ...answer };
  };

  if (onlyMissing) {
    onStep({ id: "precaution", situations, lines: [] });
    onStep({ id: "catalogue", kept: [], removed: [], missing });
    return finish({
      kind: "not-in-catalogue",
      text: say.notInCatalogue(joinNames(missing, lang)),
      professional: professionalAdvice(situations, lang),
      writtenBy: "rules",
    });
  }

  const linesFor = (ids: string[], situations: Situation[]) =>
    ids.flatMap((id) =>
      assess(context.cards[id] ?? {}, situations, lang).precautions.map((p) => ({
        ...p,
        productId: id,
      })),
    );
  onStep({
    id: "precaution",
    situations,
    lines: linesFor(mentioned, situations).map((p) => p.text),
  });

  const drafting = performance.now();
  const draft = await safeDraft(deps, question, lang, passages);
  mark("model", drafting);
  base.degraded ||= deps.model !== null && draft === null;

  const unrelated = draft?.subject === "unrelated" && draft.products.length === 0;
  if (unrelated && situations.length === 0 && mentioned.length === 0) {
    onStep({ id: "catalogue", kept: [], removed: [], missing: [] });
    return finish({ kind: "off-topic", text: say.offTopic, writtenBy: "rules" });
  }

  const checking = performance.now();
  const suggested = draft ? draft.products : picksFromPassages(passages, mentioned, context);
  const { kept, removed } = checkPicks(suggested, situations, lang, context);
  const refused = mentioned.filter(
    (id) => assess(context.cards[id] ?? {}, situations, lang).status === "avoid",
  );
  for (const id of refused)
    if (!removed.some((r) => r.id === id)) removed.push({ id, why: "precaution" });
  mark("check", checking);
  onStep({
    id: "catalogue",
    kept: kept.map((k) => context.products.get(k.id)!.name[lang]),
    removed: removed.map((r) => context.products.get(r.id)?.name[lang] ?? r.id),
    missing,
  });

  const evidence = [
    ...passages.map((p) => p.content),
    ...kept.map((k) => `${nameOf(k.id)} ${deps.prices(k.id)}`),
    ...mentioned.map(deps.prices),
  ].join("\n");
  const allowed = [...kept.map((k) => k.id), ...mentioned];
  const trusted = (text: string) =>
    checkText(text, evidence, question.text, allowed, context) === null;
  const useReply = draft?.answered === true && trusted(draft.reply);
  const products = kept.map(({ id, reason, assessment }) => {
    const card = context.cards[id]!;
    return {
      id,
      status: assessment.status,
      // Where safety matters, the reason is the guide's own line.
      reason:
        situations.length === 0 && useReply && trusted(reason) ? reason : guideReason(card, lang),
      // Without a situation, the customer still sees who should not use the oil.
      precautions:
        situations.length === 0 ? standingPrecautions(card, lang) : assessment.precautions,
    };
  });
  const missingToo = missing.length > 0 ? `${say.alsoMissing(joinNames(missing, lang))}\n` : "";
  const sourceOf = (p: Passage): Source => ({
    slug: p.slug,
    lang: p.lang,
    heading: p.heading,
    part: p.part,
  });

  if (situations.length > 0) {
    const quoted = linesFor(mentioned, situations);
    const notes = situationNotes(deps.general[lang], situations).map((text) => ({
      text,
      lang,
      slug: "section-4",
    }));
    const concern = joinNames(
      situations.map((s) => say.situations[s]),
      lang,
    );
    const ruledOut = [...context.products.keys()].filter(
      (id) => assess(context.cards[id] ?? {}, situations, lang).status === "avoid",
    );
    const sentences: string[] = [];
    if (refused.length > 0) sentences.push(say.no(joinNames(refused.map(nameOf), lang)));
    else if (quoted.length > 0) sentences.push(say.careful(joinNames(mentioned.map(nameOf), lang)));
    else if (ruledOut.length > 0)
      sentences.push(
        say.avoidList(concern, joinNames(ruledOut.slice(0, LISTED_OILS).map(nameOf), lang)),
      );
    if (situations.some((s) => s === "medical" || s === "hair-growth"))
      sentences.push(say.notMedicine);
    if (products.some((p) => p.status === "no-information"))
      sentences.push(say.noInformation(concern));
    else if (products.some((p) => !mentioned.includes(p.id))) sentences.push(say.others);
    else if (sentences.length === 0) sentences.push(say.noInformation(concern));
    const precautions = [...quoted, ...notes];
    if (precautions.length > 0) sentences.push(say.guideSays);
    return finish({
      kind: "warning",
      text: missingToo + sentences.join(" "),
      precautions,
      products,
      situations,
      professional: professionalAdvice(situations, lang),
      sources: [
        ...[...new Set(quoted.map((p) => p.productId))].map((id): Source => {
          const line = quoted.find((p) => p.productId === id)!;
          return {
            slug: id,
            lang: line.lang,
            heading: context.products.get(id)!.name[line.lang],
            part: "precautions",
          };
        }),
        ...(notes.length > 0
          ? [{ slug: "section-4", lang, heading: say.generalAdvice, part: "body" as const }]
          : []),
      ],
      removed,
      writtenBy: "rules",
    });
  }

  const cited = passages.filter((p) => allowed.includes(p.slug) || p.kind !== "card");
  const sources = (cited.length ? cited : passages).slice(0, 3).map(sourceOf);

  if (draft && useReply) {
    return finish({
      kind: "answer",
      text: missingToo + draft.reply.trim(),
      products,
      sources,
      removed,
      writtenBy: "model",
    });
  }
  const best = passages[0];
  if (!best || (draft && !draft.answered && products.length === 0)) {
    return finish({ kind: "unknown", text: say.unknown, writtenBy: "rules", removed });
  }
  const showsOils = best.kind === "card" || (draft !== null && products.length > 0);
  const priced = asksPrice(question.text) ? mentioned : [];
  return finish({
    kind: "answer",
    text:
      missingToo +
      (priced.length
        ? priced.map((id) => `${sentenceCase(nameOf(id))}: ${deps.prices(id)}.`).join("\n")
        : showsOils
          ? say.fromGuide
          : `${say.fromGuide}\n${quotePassage(best)}`),
    products: showsOils ? products : [],
    sources: showsOils ? sources : [sourceOf(best)],
    removed,
    writtenBy: "guide",
  });
}
