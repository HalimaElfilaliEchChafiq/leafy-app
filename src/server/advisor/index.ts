import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { LANGUAGES, type Language } from "@/core/catalog";
import { createMentionFinder, knownNameWords } from "@/core/mentions";
import { generalPrecautions } from "@/core/safety";
import { fold } from "@/core/text";
import { db } from "@/db/client";
import { advisorCache, advisorEvents, kbSections } from "@/db/schema";
import { loadCards, searchKnowledge } from "../knowledge";
import { listProducts, priceLine } from "../store";
import { configuredModel, type AdvisorModel } from "./model";
import {
  answerQuestion,
  type AdvisorDeps,
  type Answer,
  type Question,
  type Step,
} from "./pipeline";

const PASSAGES = 5;

export async function advisorDeps(
  model: AdvisorModel | null = configuredModel(),
): Promise<AdvisorDeps> {
  const [products, cards, sections] = await Promise.all([
    listProducts(),
    loadCards(),
    db().select().from(kbSections).where(eq(kbSections.slug, "section-4")),
  ]);
  const byId = new Map(products.map((p) => [p.id, p]));
  const general = Object.fromEntries(
    LANGUAGES.map((lang) => [
      lang,
      generalPrecautions(sections.find((s) => s.lang === lang)?.body ?? ""),
    ]),
  ) as Record<Language, string[]>;
  return {
    context: {
      products: byId,
      cards,
      findProducts: createMentionFinder(products),
      knownWords: knownNameWords(products),
    },
    general,
    prices: (id) => {
      const product = byId.get(id);
      return product ? priceLine(product) : "";
    },
    search: (question, lang) => searchKnowledge(question, lang, PASSAGES),
    model,
  };
}

type Cached = { answer: Answer; steps: Step[] };

/** Answers a question, reusing the checked answer when nothing has changed since. */
export async function ask(
  question: Question,
  onStep: (step: Step) => void = () => {},
): Promise<Answer> {
  const model = configuredModel();
  const cacheable = !question.history?.length;
  const key = createHash("sha256")
    .update([model?.name ?? "guide", question.lang ?? "", fold(question.text)].join("|"))
    .digest("hex");
  if (cacheable) {
    const [hit] = await db().select().from(advisorCache).where(eq(advisorCache.key, key));
    if (hit) {
      const { answer, steps } = hit.answer as Cached;
      steps.forEach(onStep);
      return { ...answer, timings: { ...answer.timings, cached: 1 } };
    }
  }
  const steps: Step[] = [];
  const answer = await answerQuestion(await advisorDeps(model), question, (step) => {
    steps.push(step);
    onStep(step);
  });
  await db()
    .insert(advisorEvents)
    .values({
      lang: answer.lang,
      mode: answer.writtenBy,
      situations: answer.situations,
      removed: answer.removed.map((r) => r.id),
      recommended: answer.products.map((p) => p.id),
      timings: answer.timings,
    });
  if (cacheable && !answer.degraded) {
    const value: Cached = { answer, steps };
    await db().insert(advisorCache).values({ key, answer: value }).onConflictDoNothing();
  }
  return answer;
}
