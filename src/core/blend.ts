import { displayName, type Catalog, type FormatId, type Product } from "./catalog";
import { blendPrice } from "./pricing";

export const MIN_OILS = 2;
export const MAX_OILS = 4;
export const BLEND_FORMATS = ["classic-30", "pipette-30", "classic-50"] as const;
export type BlendFormat = (typeof BLEND_FORMATS)[number];

/** Volumes are handled in hundredths of a millilitre so that sums are exact. */
const UNITS_PER_ML = 100;
const units = (ml: number) => Math.round(ml * UNITS_PER_ML);

export type BlendPart = { productId: string; ml: number };
export type BlendIssueCode =
  | "unknown-oil"
  | "duplicate-oil"
  | "invalid-volume"
  | "too-few-oils"
  | "too-many-oils"
  | "wrong-total"
  | "too-strong"
  | "essential-total"
  | "no-carrier";
export type BlendIssue = { code: BlendIssueCode; productId?: string; message: string };

export function maxMl(product: Product, totalMl: number): number {
  return Math.floor(units((product.max_blend_percent / 100) * totalMl)) / UNITS_PER_ML;
}

export function isBlendFormat(format: FormatId): format is BlendFormat {
  return (BLEND_FORMATS as readonly string[]).includes(format);
}

export function checkBlend(
  catalog: Pick<Catalog, "products" | "formats" | "essential_oil_limit_percent">,
  parts: BlendPart[],
  format: BlendFormat,
): BlendIssue[] {
  const issues: BlendIssue[] = [];
  const total = catalog.formats[format].volume_ml;
  const byId = new Map(catalog.products.map((p) => [p.id, p]));

  if (parts.length < MIN_OILS)
    issues.push({ code: "too-few-oils", message: `Choose at least ${MIN_OILS} oils.` });
  if (parts.length > MAX_OILS)
    issues.push({ code: "too-many-oils", message: `A blend holds up to ${MAX_OILS} oils.` });
  if (new Set(parts.map((p) => p.productId)).size !== parts.length)
    issues.push({ code: "duplicate-oil", message: "Each oil can appear only once." });

  let sum = 0;
  let essential = 0;
  let hasCarrier = false;
  for (const { productId, ml } of parts) {
    const product = byId.get(productId);
    if (!product) {
      issues.push({ code: "unknown-oil", productId, message: "This oil is not in the catalogue." });
      continue;
    }
    if (!Number.isFinite(ml) || units(ml) <= 0) {
      issues.push({
        code: "invalid-volume",
        productId,
        message: `Set a volume for ${displayName(product)}.`,
      });
      continue;
    }
    sum += units(ml);
    if (product.kind === "essential") essential += units(ml);
    if (product.max_blend_percent === 100) hasCarrier = true;
    if (units(ml) > units(maxMl(product, total))) {
      issues.push({
        code: "too-strong",
        productId,
        message: `${displayName(product)} is limited to ${product.max_blend_percent}% of a blend: ${maxMl(product, total)} ml in ${total} ml.`,
      });
    }
  }

  const essentialLimit = (catalog.essential_oil_limit_percent / 100) * total;
  if (essential > units(essentialLimit)) {
    issues.push({
      code: "essential-total",
      message: `Essential oils together are limited to ${catalog.essential_oil_limit_percent}% of a blend: ${essentialLimit} ml in ${total} ml.`,
    });
  }
  if (parts.length > 0 && !hasCarrier)
    issues.push({
      code: "no-carrier",
      message: "Add a gentle base oil, such as sweet almond or jojoba.",
    });
  if (sum !== units(total)) {
    const difference = Math.abs(units(total) - sum) / UNITS_PER_ML;
    issues.push({
      code: "wrong-total",
      message:
        sum < units(total)
          ? `Add ${difference} ml to fill the ${total} ml bottle.`
          : `Remove ${difference} ml: the bottle holds ${total} ml.`,
    });
  }
  return issues;
}

export function priceBlend(catalog: Catalog, parts: BlendPart[], format: BlendFormat): number {
  const byId = new Map(catalog.products.map((p) => [p.id, p]));
  const priced = parts.map(({ productId, ml }) => {
    const product = byId.get(productId);
    if (!product) throw new RangeError(`Unknown oil: ${productId}`);
    return { perMl: product.per_ml, ml };
  });
  return blendPrice(catalog, priced, format);
}
