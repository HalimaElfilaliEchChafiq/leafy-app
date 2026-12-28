"use client";

import { Plus, X } from "lucide-react";
import { Slider } from "radix-ui";
import { useId, useMemo, useState } from "react";
import {
  BLEND_FORMATS,
  checkBlend,
  MAX_OILS,
  maxMl,
  MIN_OILS,
  priceBlend,
  type BlendFormat,
  type BlendPart,
} from "@/core/blend";
import { BLEND_NAME_LENGTH } from "@/core/cart";
import { displayName, type Catalog, type Product } from "@/core/catalog";
import { formatMad } from "@/core/pricing";
import { AddToCart } from "./add-to-cart";
import { BlendBottle } from "./blend-bottle";
import { CheckStrip } from "./ui";

const ESSENTIAL_SCALE_ML = 5;
const ESSENTIAL_STEP = 0.1;
const OIL_STEP = 0.5;
const THUMB_PX = 24;
const GROUPS: { kind: Product["kind"]; label: string }[] = [
  { kind: "pressed", label: "Pressed oils" },
  { kind: "infused", label: "Infused oils" },
  { kind: "essential", label: "Essential oils, a few drops" },
];
const round = (value: number) => Math.round(value * 100) / 100;

export type BlendStart = { name: string; format: BlendFormat; parts: BlendPart[] };
type Props = { catalog: Catalog; start: BlendStart };

function PartRow({
  product,
  ml,
  total,
  stopped,
  onChange,
  onRemove,
}: {
  product: Product;
  ml: number;
  total: number;
  stopped: boolean;
  onChange: (ml: number) => void;
  onRemove: () => void;
}) {
  const essential = product.kind === "essential";
  const scale = essential ? ESSENTIAL_SCALE_ML : total;
  const limit = maxMl(product, total);
  const id = useId();
  // The centre of the thumb travels from half a thumb to the width minus half a thumb.
  const share = limit / scale;
  const mark = { left: `calc(${share * 100}% + ${(0.5 - share) * THUMB_PX}px)` };
  return (
    <li className="border-b border-line py-4">
      <div className="flex items-center justify-between gap-4">
        <span id={id} className="font-display text-lg">
          {displayName(product)}
        </span>
        <span className="flex items-center gap-1">
          <output className="text-sm font-bold tabular-nums">{ml} ml</output>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${displayName(product)}`}
            className="grid size-11 place-items-center text-soft hover:text-danger"
          >
            <X aria-hidden strokeWidth={1.5} className="size-4.5" />
          </button>
        </span>
      </div>
      <Slider.Root
        value={[ml]}
        min={0}
        max={scale}
        step={essential ? ESSENTIAL_STEP : OIL_STEP}
        onValueChange={([value]) => onChange(value!)}
        className="relative flex h-8 touch-none items-center select-none"
      >
        <Slider.Track className="relative h-1.5 grow rounded-full bg-line">
          <Slider.Range
            className={`absolute h-full rounded-full ${stopped ? "bg-warning-line" : "bg-leaf"}`}
          />
          {limit < scale && (
            <span
              aria-hidden
              className="absolute inset-y-0 right-0 rounded-r-full forbidden"
              style={mark}
            />
          )}
        </Slider.Track>
        {limit < scale && (
          <span aria-hidden className="absolute inset-y-1 w-0.5 bg-warning" style={mark} />
        )}
        <Slider.Thumb
          aria-labelledby={id}
          aria-valuetext={`${ml} millilitres`}
          className="block size-6 rounded-full border-2 border-forest bg-paper transition-colors hover:bg-gold"
        />
      </Slider.Root>
      {product.max_blend_percent < 100 && (
        <p className="text-xs text-warning">
          Most allowed: {limit} ml, or {product.max_blend_percent}% of {total} ml
        </p>
      )}
    </li>
  );
}

export function BlendBuilder({ catalog, start }: Props) {
  const [name, setName] = useState(start.name);
  const [format, setFormat] = useState(start.format);
  const [parts, setParts] = useState(start.parts);
  const [stop, setStop] = useState<{ productId: string; message: string } | null>(null);
  const byId = useMemo(() => new Map(catalog.products.map((p) => [p.id, p])), [catalog]);
  const total = catalog.formats[format].volume_ml;
  const issues = checkBlend(catalog, parts, format);
  const blocking = issues.find((i) => i.code !== "wrong-total") ?? issues[0];
  const filled = round(parts.reduce((sum, p) => sum + p.ml, 0));
  const price = priceBlend(catalog, parts, format);
  const base = parts
    .filter((p) => byId.get(p.productId)!.max_blend_percent === 100)
    .sort((a, b) => b.ml - a.ml)[0];
  const others = round(filled - (base?.ml ?? 0));
  const blendable = catalog.products.filter((p) => !p.formats.includes("jar-30"));

  const change = (productId: string, wanted: number) => {
    const product = byId.get(productId)!;
    const limit = maxMl(product, total);
    const allEssential = (catalog.essential_oil_limit_percent / 100) * total;
    const otherEssential = parts.reduce(
      (sum, p) =>
        p.productId !== productId && byId.get(p.productId)!.kind === "essential" ? sum + p.ml : sum,
      0,
    );
    const room =
      product.kind === "essential" ? Math.min(limit, round(allEssential - otherEssential)) : limit;
    const ml = round(Math.min(wanted, room));
    setParts(parts.map((p) => (p.productId === productId ? { productId, ml } : p)));
    if (wanted <= room) return setStop(null);
    const why =
      product.kind === "essential"
        ? "Essential oils are very concentrated and can irritate the skin."
        : "This oil is too strong to use in a larger share.";
    const rule =
      room < limit
        ? `Essential oils together are limited to ${catalog.essential_oil_limit_percent}% of a blend: ${allEssential} ml in ${total} ml.`
        : `${displayName(product)} is limited to ${product.max_blend_percent}% of a blend: ${limit} ml in ${total} ml.`;
    setStop({ productId, message: `${rule} ${why}` });
  };
  const add = (productId: string) => {
    if (!productId) return;
    setStop(null);
    setParts([...parts, { productId, ml: 0 }]);
  };
  const changeFormat = (next: BlendFormat) => {
    // Keep the proportions when the bottle changes.
    const ratio = catalog.formats[next].volume_ml / total;
    setFormat(next);
    setParts(parts.map((p) => ({ ...p, ml: round(Math.floor(p.ml * ratio * 10 + 1e-6) / 10) })));
    setStop(null);
  };

  return (
    <div className="shell grid gap-6 pb-24 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
      <div className="sticky top-24 z-10 flex items-center gap-4 self-start border-b border-line bg-ivory py-2 max-lg:-mx-5 max-lg:px-5 lg:top-28 lg:border-0 lg:bg-sand lg:px-10 lg:py-12">
        <BlendBottle
          name={name}
          total={total}
          className="h-20 w-11 shrink-0 lg:h-[34rem] lg:w-full"
          parts={parts.map((p) => ({
            id: p.productId,
            name: byId.get(p.productId)!.name.en.replace(/ \(.*/, ""),
            ml: p.ml,
          }))}
        />
        <p aria-hidden className="flex flex-1 items-baseline justify-between gap-4 lg:hidden">
          <span
            className={`text-sm tabular-nums ${filled > total ? "font-bold text-warning" : "text-soft"}`}
          >
            {filled} of {total} ml
          </span>
          <span className="font-bold tabular-nums">{formatMad(price)}</span>
        </p>
      </div>
      <div>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="text-sm font-bold">
            Name on the label
            <input
              value={name}
              maxLength={BLEND_NAME_LENGTH}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 field font-normal"
            />
          </label>
          <label className="text-sm font-bold">
            Bottle
            <select
              value={format}
              onChange={(e) => changeFormat(e.target.value as BlendFormat)}
              className="mt-1.5 field font-normal"
            >
              {BLEND_FORMATS.map((f) => (
                <option key={f} value={f}>
                  {catalog.formats[f].label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <h2 className="mt-10 text-xl">Your oils</h2>
        {parts.length === 0 && (
          <p className="mt-3 text-soft">
            Choose {MIN_OILS} to {MAX_OILS} oils. Start with a light base, such as sweet almond or
            jojoba.
          </p>
        )}
        <ul className="mt-2">
          {parts.map((part) => (
            <PartRow
              key={part.productId}
              product={byId.get(part.productId)!}
              ml={part.ml}
              total={total}
              stopped={stop?.productId === part.productId}
              onChange={(ml) => change(part.productId, ml)}
              onRemove={() => {
                setParts(parts.filter((p) => p.productId !== part.productId));
                setStop(null);
              }}
            />
          ))}
        </ul>
        <div role="alert">
          {stop && (
            <CheckStrip title="Stopped at the limit" className="mt-5">
              {stop.message}
            </CheckStrip>
          )}
        </div>
        {parts.length < MAX_OILS && (
          <label className="relative mt-5 block text-sm font-bold">
            Add an oil
            <Plus aria-hidden strokeWidth={1.5} className="absolute bottom-3.5 left-3 size-4.5" />
            <select
              value=""
              onChange={(e) => add(e.target.value)}
              className="mt-1.5 field pl-10 font-normal"
            >
              <option value="">Choose from the catalogue</option>
              {GROUPS.map((group) => (
                <optgroup key={group.kind} label={group.label}>
                  {blendable
                    .filter(
                      (p) => p.kind === group.kind && !parts.some((x) => x.productId === p.id),
                    )
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {displayName(p)}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </label>
        )}

        <div className="mt-8 border-t border-forest pt-6">
          <div className="flex items-baseline justify-between gap-6">
            <p className="text-sm tabular-nums">
              {filled} of {total} ml
            </p>
            <p data-testid="price" aria-live="polite" className="text-xl tabular-nums">
              {formatMad(price)}
            </p>
          </div>
          <div className="min-h-12 py-2 text-sm">
            {blocking ? (
              <p className={filled > total && !stop ? "font-bold text-warning" : "text-soft"}>
                {blocking.message}{" "}
                {blocking.code === "wrong-total" && base && total - others > 0 && (
                  <button
                    type="button"
                    className="min-h-9 font-bold text-ink underline underline-offset-4"
                    onClick={() => change(base.productId, round(total - others))}
                  >
                    Set {displayName(byId.get(base.productId)!).toLowerCase()} to{" "}
                    {round(total - others)} ml
                  </button>
                )}
              </p>
            ) : (
              <p className="text-success">The bottle is full and the blend is within our limits.</p>
            )}
          </div>
          <AddToCart
            key={JSON.stringify([name, format, parts])}
            label="Add this blend to the cart"
            disabled={issues.length > 0 || name.trim() === ""}
            line={{ kind: "blend", name: name.trim() || "My blend", format, parts, quantity: 1 }}
          />
          <p className="text-xs text-soft">
            The price is the sum of the oils, the bottle and a {formatMad(catalog.blending_fee)}{" "}
            blending fee, rounded up to the next {catalog.rounding} MAD. Do a patch test before
            first use.
          </p>
        </div>
      </div>
    </div>
  );
}
