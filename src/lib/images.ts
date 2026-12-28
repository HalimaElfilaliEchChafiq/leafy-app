import type { FormatId } from "@/core/catalog";

export const productImage = (id: string, format: FormatId) =>
  `/images/products/${id}.${format}.webp`;
export const PRODUCT_IMAGE_SIZE = 1200;
