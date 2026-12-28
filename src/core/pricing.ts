import type { Catalog, FormatId, Policies, Product } from "./catalog";

type PriceRules = Pick<Catalog, "rounding" | "formats" | "blending_fee">;

/** Rounds up, ignoring floating point noise such as 95.00000000000001. */
export function roundUpTo(value: number, step: number): number {
  return Math.ceil(Number((value / step).toFixed(6))) * step;
}

export function productPrice(
  rules: PriceRules,
  product: Pick<Product, "per_ml" | "formats">,
  format: FormatId,
): number {
  if (!product.formats.includes(format)) {
    throw new RangeError(`Format ${format} is not sold for this product`);
  }
  const { volume_ml, packaging } = rules.formats[format];
  return roundUpTo(product.per_ml * volume_ml + packaging, rules.rounding);
}

export type PricedPart = { perMl: number; ml: number };

export function blendPrice(rules: PriceRules, parts: PricedPart[], format: FormatId): number {
  const oils = parts.reduce((sum, part) => sum + part.perMl * part.ml, 0);
  return roundUpTo(oils + rules.formats[format].packaging + rules.blending_fee, rules.rounding);
}

export function formatMad(amount: number): string {
  const digits = Number.isInteger(amount) ? 0 : 2;
  return `${amount.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })} MAD`;
}

export function normalizeCity(city: string): string {
  return city
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}]+/gu, " ")
    .trim()
    .toLowerCase();
}

/** Spellings customers use for the free-delivery cities. */
const CITY_ALIASES: Record<string, string> = { fez: "fes", فاس: "fes", مكناس: "meknes" };

export function deliveryFee(policies: Policies, city: string, subtotal: number): number {
  const key = normalizeCity(city);
  const canonical = CITY_ALIASES[key] ?? key;
  const free = policies.delivery.free_cities.some((c) => normalizeCity(c) === canonical);
  if (free || subtotal >= policies.delivery.free_from) return 0;
  return policies.delivery.flat_fee;
}
