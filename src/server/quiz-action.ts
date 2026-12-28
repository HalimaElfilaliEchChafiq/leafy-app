"use server";

import { z } from "zod";
import { CONCERNS, type Concern } from "@/core/catalog";
import { recommend, type Recommendation } from "@/core/quiz";
import { SITUATIONS } from "@/core/situations";
import { summarise, type ProductSummary } from "./advisor/cards";
import { loadCards } from "./knowledge";
import { listProducts } from "./store";

const Concerns = z.enum(Object.keys(CONCERNS) as [Concern, ...Concern[]]);
const AnswersSchema = z.object({
  goal: Concerns,
  second: Concerns.optional(),
  texture: z.enum(["light", "medium", "rich", "any"]),
  scent: z.enum(["none", "any"]),
  situations: z.array(z.enum(SITUATIONS)).max(SITUATIONS.length),
});

export type QuizResult = Recommendation & { product: ProductSummary };

export async function quizAction(answers: unknown): Promise<QuizResult[]> {
  const parsed = AnswersSchema.parse(answers);
  const [products, cards] = await Promise.all([listProducts(), loadCards()]);
  const byId = new Map(products.map((p) => [p.id, p]));
  return recommend(products, cards, parsed).map((r) => ({
    ...r,
    product: summarise(byId.get(r.productId)!),
  }));
}
