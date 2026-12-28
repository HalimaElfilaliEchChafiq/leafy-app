import Image from "next/image";
import type { FormatId } from "@/core/catalog";
import { productImage, PRODUCT_IMAGE_SIZE } from "@/lib/images";

type Props = {
  id: string;
  format: FormatId;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  /** Fills more of the tile, for the plain bottles in lists. */
  close?: boolean;
};

/**
 * The picture sits on a sand ground that is there before the file arrives. Its sides fade into
 * that ground, so that no edge shows when the tile is wider than the picture.
 */
export function ProductImage({ id, format, alt, sizes, priority, className = "", close }: Props) {
  return (
    <div className={`aspect-square overflow-hidden bg-sand ${className}`}>
      <Image
        src={productImage(id, format)}
        alt={alt}
        width={PRODUCT_IMAGE_SIZE}
        height={PRODUCT_IMAGE_SIZE}
        sizes={sizes}
        preload={priority}
        fetchPriority={priority ? "high" : "auto"}
        className={`size-full mask-[linear-gradient(90deg,transparent_10%,black_30%,black_70%,transparent_90%)] object-contain ${close ? "origin-[50%_62%] scale-[1.17]" : ""}`}
      />
    </div>
  );
}
