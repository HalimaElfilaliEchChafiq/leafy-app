import { displayName, KIND_LABELS, type FormatId, type Language } from "@/core/catalog";
import type { StoreProduct } from "../store";

/** What the browser needs to draw a recommended product. */
export type ProductSummary = {
  id: string;
  name: string;
  kind: string;
  format: FormatId;
  formatLabel: string;
  price: number;
  inStock: boolean;
};

export function summarise(product: StoreProduct, lang: Language = "en"): ProductSummary {
  const byPrice = [...product.variants].sort((a, b) => a.price - b.price);
  // The cheapest size that can be bought now.
  const variant = byPrice.find((v) => v.stock > 0) ?? byPrice[0]!;
  return {
    id: product.id,
    name: lang === "en" ? displayName(product) : product.name[lang],
    kind: KIND_LABELS[product.kind],
    format: variant.format,
    formatLabel: variant.label,
    price: variant.price,
    inStock: variant.stock > 0,
  };
}
