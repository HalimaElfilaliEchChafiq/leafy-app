import type { Language, Product } from "@/core/catalog";
import { findOutsideOils } from "@/core/mentions";
import { assess, hasForbiddenClaim, type Assessment, type CardSet } from "@/core/safety";
import { detectSituations, LASTING_SITUATIONS, type Situation } from "@/core/situations";
import { CLAIMED_NUMBER, fold, latinDigits } from "@/core/text";
import type { Draft } from "./model";

export type CatalogueContext = {
  products: Map<string, Product>;
  cards: Record<string, CardSet>;
  findProducts: (text: string) => string[];
  knownWords: Set<string>;
};

export type Pick = { id: string; reason: string; assessment: Assessment };
export type Removal = { id: string; why: "not-in-catalogue" | "precaution" };

/** Keeps the picks that exist in the catalogue and that no precaution rules out. */
export function checkPicks(
  picks: Draft["products"],
  situations: Situation[],
  lang: Language,
  context: CatalogueContext,
): { kept: Pick[]; removed: Removal[] } {
  const kept: Pick[] = [];
  const removed: Removal[] = [];
  for (const { id, reason } of picks) {
    if (kept.some((k) => k.id === id) || removed.some((r) => r.id === id)) continue;
    const cards = context.cards[id];
    if (!context.products.has(id) || !cards) {
      removed.push({ id, why: "not-in-catalogue" });
      continue;
    }
    const assessment = assess(cards, situations, lang);
    if (assessment.status === "avoid") removed.push({ id, why: "precaution" });
    else kept.push({ id, reason: reason.trim(), assessment });
  }
  return { kept, removed };
}

/** The first line of the card that says how to use the oil, in the customer's language. */
export function guideReason(cards: CardSet, lang: Language): string {
  const card = cards[lang] ?? cards.en;
  return (card?.uses[0] ?? card?.properties[0] ?? "").replace(/\.$/, "");
}

const NUMBER = /\d+(?:[.,]\d+)?/g;
const matches = (text: string, pattern: RegExp) => latinDigits(text).match(pattern) ?? [];

export type TextProblem =
  "claim" | "outside-oil" | "invented-number" | "unchecked-product" | "empty";

/** The model's own words are shown only when every one of these checks passes. */
export function checkText(
  text: string,
  evidence: string,
  question: string,
  allowedProducts: string[],
  context: CatalogueContext,
): TextProblem | null {
  if (!text.trim()) return "empty";
  if (hasForbiddenClaim(text)) return "claim";
  // Who may use an oil during pregnancy, with an allergy or on a child is for the guide to say.
  if (detectSituations(text).some((s) => LASTING_SITUATIONS.includes(s))) return "claim";
  if (findOutsideOils(text, context.knownWords).length > 0) return "outside-oil";
  const known = new Set(matches(evidence, NUMBER));
  if (matches(text, CLAIMED_NUMBER).some((n) => !new Set(matches(evidence, CLAIMED_NUMBER)).has(n)))
    return "invented-number";
  for (const n of matches(question, NUMBER)) known.add(n);
  if (matches(text, NUMBER).some((n) => !known.has(n))) return "invented-number";
  const evidenceProducts = new Set([...allowedProducts, ...context.findProducts(evidence)]);
  if (context.findProducts(fold(text)).some((id) => !evidenceProducts.has(id)))
    return "unchecked-product";
  return null;
}
