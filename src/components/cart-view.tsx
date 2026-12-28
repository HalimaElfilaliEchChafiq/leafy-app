"use client";

import { useEffect, useState } from "react";
import { formatMad } from "@/core/pricing";
import type { CartLine } from "@/core/cart";
import { lineKey } from "@/core/cart";
import { quoteAction } from "@/server/actions";
import type { PricedLine, Quote } from "@/server/checkout";
import { BlendBottle } from "./blend-bottle";
import { useCart } from "./cart";
import { ProductImage } from "./product-image";
import type { FormatId } from "@/core/catalog";
import { Quantity } from "./quantity";
import { Button, ButtonLink } from "./ui";

/** Asks the server for prices each time the cart or the city changes. */
export function useQuote(lines: CartLine[], ready: boolean, city = "") {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!ready || lines.length === 0) return;
    let current = true;
    const timer = setTimeout(
      () =>
        void quoteAction(lines, city).then(
          (result) => {
            if (!current) return;
            setQuote(result);
            setFailed(result === null);
          },
          () => current && setFailed(true),
        ),
      quote ? 200 : 0,
    );
    return () => {
      current = false;
      clearTimeout(timer);
    };
    // The previous quote only decides the delay.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines, ready, city, attempt]);
  return { quote, failed, retry: () => setAttempt((n) => n + 1) };
}

function LineImage({ line }: { line: PricedLine }) {
  if (line.image)
    return (
      <ProductImage
        id={line.image.productId}
        format={line.image.format as FormatId}
        alt=""
        sizes="112px"
      />
    );
  return (
    <div aria-hidden className="relative aspect-square self-start overflow-hidden bg-sand">
      <BlendBottle
        name={line.blend!.name}
        total={Math.round(line.blend!.parts.reduce((sum, p) => sum + p.ml, 0))}
        parts={line.blend!.parts.map((p) => ({ id: p.productId, name: "", ml: p.ml }))}
        className="absolute inset-0 size-full py-2"
      />
    </div>
  );
}

export function CartView() {
  const cart = useCart();
  const { quote, failed, retry } = useQuote(cart.lines, cart.ready);

  if (cart.ready && cart.lines.length === 0)
    return (
      <div className="shell pb-24">
        <p className="max-w-md text-soft">
          Your cart is empty. Four questions are enough to find an oil that fits.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/quiz">Find your oil</ButtonLink>
          <ButtonLink href="/shop" tone="line">
            See all oils
          </ButtonLink>
        </div>
      </div>
    );
  if (failed)
    return (
      <div role="alert" className="shell pb-24">
        <p>The prices could not be loaded.</p>
        <Button className="mt-5" onClick={retry}>
          Try again
        </Button>
      </div>
    );
  if (!quote)
    return (
      <div role="status" className="shell space-y-4 pb-24">
        <span className="sr-only">Loading your cart</span>
        <div className="h-28 max-w-3xl skeleton" />
        <div className="h-28 max-w-3xl skeleton" />
      </div>
    );
  const quantities = new Map(cart.lines.map((l) => [lineKey(l), l.quantity]));
  return (
    <div className="shell grid gap-12 pb-24 lg:grid-cols-[1.8fr_1fr] lg:gap-20">
      <div>
        {quote.problems.map((p) => (
          <div
            key={p.key}
            role="alert"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 border-s-4 border-danger bg-danger-ground px-4 py-2 text-sm"
          >
            <p>{p.message}</p>
            <button
              type="button"
              className="min-h-11 font-bold underline underline-offset-4"
              onClick={() => cart.setQuantity(p.key, 0)}
            >
              Remove it
            </button>
          </div>
        ))}
        <ul className="border-t border-line">
          {quote.lines
            .filter((line) => quantities.has(line.key))
            .map((line) => {
              const quantity = quantities.get(line.key)!;
              return (
                <li
                  key={line.key}
                  className="grid grid-cols-[5.5rem_1fr] gap-4 border-b border-line py-5 sm:grid-cols-[7rem_1fr_auto]"
                >
                  <LineImage line={line} />
                  <div>
                    <h2 className="text-lg">{line.title}</h2>
                    <p className="text-sm text-soft">{line.format}</p>
                    {line.details && <p className="text-sm text-soft">{line.details}</p>}
                    <div className="mt-3 flex items-center gap-4">
                      <Quantity
                        value={quantity}
                        label={line.title}
                        onChange={(q) => cart.setQuantity(line.key, q)}
                      />
                      <button
                        type="button"
                        className="min-h-11 text-sm underline underline-offset-4"
                        onClick={() => cart.setQuantity(line.key, 0)}
                      >
                        Remove<span className="sr-only"> {line.title}</span>
                      </button>
                    </div>
                  </div>
                  <p className="font-bold tabular-nums max-sm:col-start-2">
                    {formatMad(quantity * line.unitPrice)}
                  </p>
                </li>
              );
            })}
        </ul>
      </div>
      <section
        aria-label="Summary"
        className="self-start border-t border-forest pt-5 lg:sticky lg:top-28"
      >
        <dl className="flex items-baseline justify-between">
          <dt>Subtotal</dt>
          <dd aria-live="polite" className="text-xl tabular-nums">
            {formatMad(quote.subtotal)}
          </dd>
        </dl>
        <p className="mt-2 text-sm text-soft">
          Delivery is worked out from your city. You pay in cash when the order arrives.
        </p>
        {quote.lines.length > 0 && quote.problems.length === 0 && (
          <ButtonLink href="/checkout" className="mt-6 w-full">
            Go to checkout
          </ButtonLink>
        )}
      </section>
    </div>
  );
}
