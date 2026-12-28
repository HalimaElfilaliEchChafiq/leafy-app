import type { Language, Product } from "@/core/catalog";
import { findOutsideOils } from "@/core/mentions";
import {
  assess,
  hasForbiddenClaim,
  type Assessment,
  type CardSet,
  type Situation,
} from "@/core/safety";
import { fold, latinDigits } from "@/core/text";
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
    else kept.push({ id, reason: hasForbiddenClaim(reason) ? "" : reason.trim(), assessment });
  }
  return { kept, removed };
}

/** The first line of the card that says how to use the oil, in the customer's language. */
export function guideReason(cards: CardSet, lang: Language): string {
  const card = cards[lang] ?? cards.en;
  return (card?.uses[0] ?? card?.properties[0] ?? "").replace(/\.$/, "");
}

const NUMBER = /\d+(?:[.,]\d+)?/g;

export type TextProblem =
  "claim" | "outside-oil" | "invented-number" | "unchecked-product" | "empty";

/** The model's own words are shown only when every one of these checks passes. */
export function checkText(
  text: string,
  evidence: string,
  allowedProducts: string[],
  context: CatalogueContext,
): TextProblem | null {
  if (!text.trim()) return "empty";
  if (hasForbiddenClaim(text)) return "claim";
  if (findOutsideOils(text, context.knownWords).length > 0) return "outside-oil";
  const known = new Set(latinDigits(evidence).match(NUMBER) ?? []);
  if ((latinDigits(text).match(NUMBER) ?? []).some((n) => !known.has(n))) return "invented-number";
  const evidenceProducts = new Set([...allowedProducts, ...context.findProducts(evidence)]);
  if (context.findProducts(fold(text)).some((id) => !evidenceProducts.has(id)))
    return "unchecked-product";
  return null;
}
