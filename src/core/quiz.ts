import { CONCERNS, type Concern, type Product } from "./catalog";
import { assess, standingPrecautions, type CardSet, type Precaution } from "./safety";
import type { Situation } from "./situations";

export type QuizAnswers = {
  goal: Concern;
  second?: Concern;
  texture: Product["texture"] | "any";
  scent: "none" | "any";
  situations: Situation[];
};

export type Recommendation = {
  productId: string;
  score: number;
  reason: string;
  /** The answers that this oil meets, in words. */
  matches: string[];
  source: { slug: string; line: string };
  status: "caution" | "no-information" | "fits";
  precautions: Precaution[];
};

const WEIGHTS = {
  goal: 5,
  second: 3,
  texture: 2,
  wrongTexture: -4,
  scent: 2,
  readyToUse: 2,
  leading: 1,
} as const;
export const QUIZ_RESULTS = 3;

/** A rich butter is the wrong answer to "light, absorbed quickly", and the other way round. */
const isOpposite = (a: QuizAnswers["texture"], b: Product["texture"]) =>
  (a === "light" && b === "rich") || (a === "rich" && b === "light");

/** Finds the line of the card that supports the recommendation. */
const EVIDENCE: Record<Concern, RegExp> = {
  "dry-hair": /hair.*(dry|end|length|bath)|lengths|dry ends|^Dry/i,
  "damaged-hair": /damaged|fragile/i,
  "curly-hair": /curly/i,
  "dull-hair": /dull hair|shine|^Dull/i,
  "oily-scalp": /oily (scalp|hair)|oily.*scalp|scalp/i,
  dandruff: /dandruff/i,
  "dry-skin": /dry/i,
  "oily-skin": /oily/i,
  "sensitive-skin": /sensitive/i,
  "mature-skin": /mature/i,
  "dull-skin": /dull|glow|radiance/i,
  massage: /massage|scent/i,
  "body-toning": /ton(ing|ed)|firmness/i,
  beard: /beard/i,
  nails: /nail/i,
};
const HAIR_CONCERNS: Concern[] = [
  "dry-hair",
  "damaged-hair",
  "curly-hair",
  "dull-hair",
  "oily-scalp",
  "dandruff",
];

export function evidence(cards: CardSet, concern: Concern): string | null {
  const card = cards.en;
  if (!card) return null;
  const fields = HAIR_CONCERNS.includes(concern)
    ? [...card.uses, ...card.hair, ...card.properties]
    : [...card.uses, ...card.properties, ...card.skin];
  return fields.find((line) => EVIDENCE[concern].test(line)) ?? null;
}

export function recommend(
  products: Product[],
  cards: Record<string, CardSet>,
  answers: QuizAnswers,
  limit = QUIZ_RESULTS,
): Recommendation[] {
  const ranked: Recommendation[] = [];
  for (const product of products) {
    const set = cards[product.id];
    if (!set) continue;
    const goal = product.concerns.includes(answers.goal);
    const second = answers.second && product.concerns.includes(answers.second);
    if (!goal && !second) continue;
    if (answers.scent === "none" && product.scent === "strong") continue;

    const concern = goal ? answers.goal : answers.second!;
    // No source, no recommendation.
    const line = evidence(set, concern);
    if (!line) continue;

    const { status, precautions } = assess(set, answers.situations, "en");
    if (status === "avoid") continue;

    let score = goal ? WEIGHTS.goal : 0;
    if (second) score += WEIGHTS.second;
    const sameTexture = product.texture === answers.texture;
    if (sameTexture) score += WEIGHTS.texture;
    if (isOpposite(answers.texture, product.texture)) score += WEIGHTS.wrongTexture;
    const noScent = answers.scent === "none" && product.scent === "none";
    if (noScent) score += WEIGHTS.scent;
    if (product.max_blend_percent === 100) score += WEIGHTS.readyToUse;
    if (product.concerns[0] === concern) score += WEIGHTS.leading;
    ranked.push({
      productId: product.id,
      score,
      reason: line.replace(/\.$/, ""),
      matches: [
        ...(goal ? [CONCERNS[answers.goal].label.toLowerCase()] : []),
        ...(second ? [CONCERNS[answers.second!].label.toLowerCase()] : []),
        ...(sameTexture ? [`${product.texture} texture`] : []),
        ...(noScent ? ["no scent"] : []),
      ],
      source: { slug: product.id, line },
      status: answers.situations.length === 0 ? "fits" : (status as "caution" | "no-information"),
      // Without a situation, the customer still sees who should not use the oil.
      precautions: answers.situations.length === 0 ? standingPrecautions(set, "en") : precautions,
    });
  }
  return ranked
    .sort((a, b) => b.score - a.score || a.productId.localeCompare(b.productId))
    .slice(0, limit);
}
