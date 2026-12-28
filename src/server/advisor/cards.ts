import { displayName, KIND_LABELS, type FormatId, type Language } from "@/core/catalog";
import { startingPrice, type StoreProduct } from "../store";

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
  const price = startingPrice(product);
  const variant =
    product.variants.find((v) => v.price === price && v.stock > 0) ?? product.variants[0]!;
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
