"use client";

import { RadioGroup } from "radix-ui";
import { useState } from "react";
import type { FormatId } from "@/core/catalog";
import { formatMad } from "@/core/pricing";
import type { Variant } from "@/server/store";
import { AddToCart } from "./add-to-cart";
import { ProductImage } from "./product-image";
import { Quantity } from "./quantity";

type Props = {
  id: string;
  name: string;
  variants: Variant[];
  children: React.ReactNode;
  delivery: string;
};

export function ProductBuy({ id, name, variants, children, delivery }: Props) {
  const [format, setFormat] = useState<FormatId>(variants[0]!.format);
  const [quantity, setQuantity] = useState(1);
  const chosen = variants.find((v) => v.format === format)!;
  const available = Math.min(chosen.stock, 10);
  return (
    <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
      <ProductImage
        id={id}
        format={format}
        alt={`${name}, ${chosen.label}`}
        sizes="(min-width: 1024px) 52vw, 100vw"
        priority
        className="max-lg:-mx-5 max-md:max-h-[92vw] lg:sticky lg:top-28"
      />
      <div>
        {children}
        <p data-testid="price" aria-live="polite" className="mt-6 text-xl tabular-nums">
          {formatMad(chosen.price)}
        </p>
        <p className="text-xs text-soft">
          Taxes included, {formatMad(Math.round((chosen.price / chosen.volumeMl) * 100) / 100)} per
          ml
        </p>
        <RadioGroup.Root
          value={format}
          onValueChange={(value) => {
            setFormat(value as FormatId);
            setQuantity(1);
          }}
          aria-label="Format"
          className="mt-6 grid gap-2"
        >
          {variants.map((v) => (
            <RadioGroup.Item
              key={v.format}
              value={v.format}
              className="flex min-h-13 items-center justify-between gap-4 rounded-sm border border-line bg-paper px-4 py-2.5 text-left text-sm transition-colors hover:border-soft data-[state=checked]:border-forest data-[state=checked]:ring-1 data-[state=checked]:ring-forest"
            >
              <span className="flex items-center gap-3">
                <span
                  aria-hidden
                  className="grid size-4 place-items-center rounded-full border border-soft"
                >
                  <RadioGroup.Indicator className="size-2 rounded-full bg-forest" />
                </span>
                {v.label}
              </span>
              <span className="tabular-nums">
                {v.stock === 0 ? "Out of stock" : formatMad(v.price)}
              </span>
            </RadioGroup.Item>
          ))}
        </RadioGroup.Root>
        <div className="mt-5 flex flex-wrap items-start gap-3">
          <Quantity
            value={quantity}
            onChange={setQuantity}
            max={Math.max(available, 1)}
            label={name}
          />
          <AddToCart
            key={format}
            line={{ kind: "product", productId: id, format, quantity }}
            disabled={chosen.stock === 0}
            className="min-w-48 flex-1"
          />
        </div>
        <p className="mt-1 text-sm text-soft">{delivery}</p>
      </div>
    </div>
  );
}
