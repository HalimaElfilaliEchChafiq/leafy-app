import { env } from "./env";

/** A customer waits for a question. Indexing may also have to load the model from disk. */
const TIMEOUT_MS = { query: 20_000, passage: 180_000 };

/** Some models expect an instruction in front of a question. */
function asQuery(model: string, text: string): string {
  if (model.startsWith("qwen3-embedding"))
    return `Instruct: Given a customer question, retrieve the passage of the product guide that answers it\nQuery: ${text}`;
  if (model.startsWith("embeddinggemma")) return `task: search result | query: ${text}`;
  return text;
}
function asPassage(model: string, text: string): string {
  return model.startsWith("embeddinggemma") ? `title: none | text: ${text}` : text;
}

export async function embed(
  texts: string[],
  role: "query" | "passage",
  model = env().EMBEDDING_MODEL,
): Promise<number[][]> {
  const base = env().EMBEDDING_BASE_URL;
  if (!base) throw new Error("EMBEDDING_BASE_URL is not set");
  const prepare = role === "query" ? asQuery : asPassage;
  const response = await fetch(`${base}/api/embed`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ model, input: texts.map((t) => prepare(model, t)), keep_alive: "30m" }),
    signal: AbortSignal.timeout(TIMEOUT_MS[role]),
  });
  if (!response.ok) throw new Error(`Embedding request failed with status ${response.status}`);
  const { embeddings } = (await response.json()) as { embeddings: number[][] };
  return embeddings;
}

export const embeddingsEnabled = () => Boolean(env().EMBEDDING_BASE_URL);
