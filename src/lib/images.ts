import type { FormatId } from "@/core/catalog";

export const productImage = (id: string, format: FormatId) =>
  `/images/products/${id}.${format}.webp`;
export const PRODUCT_IMAGE_SIZE = 1200;

/** Pictures of the raw ingredient, for the oils that have one. */
export const INGREDIENT_IMAGES: Partial<Record<string, string>> = {
  argan: "/images/scenes/kernels.webp",
  "sweet-almond": "/images/scenes/almond.webp",
  "black-seed": "/images/scenes/black-seed.webp",
  rose: "/images/scenes/rose.webp",
};
