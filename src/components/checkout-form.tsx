"use client";

import { useActionState, useState, type ComponentProps } from "react";
import { formatMad } from "@/core/pricing";
import { placeOrderAction } from "@/server/actions";
import { useCart } from "./cart";
import { useQuote } from "./cart-view";
import { Button, ButtonLink } from "./ui";

const CITIES = [
  "Fès",
  "Meknès",
  "Rabat",
  "Casablanca",
  "Tangier",
  "Marrakech",
  "Agadir",
  "Oujda",
  "Tétouan",
  "Kénitra",
  "Salé",
];

function Field({
  label,
  hint,
  error,
  ...props
}: ComponentProps<"input"> & { label: string; hint?: string; error?: string }) {
  const id = `field-${props.name}`;
  return (
    <div>
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <input
        id={id}
        className="mt-1.5 field aria-invalid:border-danger"
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-help`}
        {...props}
      />
      <p id={`${id}-help`} className={`mt-1 text-sm ${error ? "text-danger" : "text-soft"}`}>
        {error ?? hint}
      </p>
    </div>
  );
}

export function CheckoutForm({ live }: { live: boolean }) {
  const cart = useCart();
  const [city, setCity] = useState("");
  const [state, action, pending] = useActionState(placeOrderAction, { errors: {} });
  const { quote, failed, retry } = useQuote(cart.lines, cart.ready, city);

  if (cart.ready && cart.lines.length === 0)
    return (
      <div className="shell pb-24">
        <p className="text-soft">Your cart is empty.</p>
        <ButtonLink href="/shop" className="mt-6">
          See all oils
        </ButtonLink>
      </div>
    );
  return (
    <form action={action} className="shell grid gap-12 pb-24 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
      <div className="space-y-5">
        <input type="hidden" name="cart" value={JSON.stringify(cart.lines)} />
        {quote && (
          <p className="flex justify-between border-y border-line py-3 text-sm lg:hidden">
            <a href="#order" className="font-bold underline underline-offset-4">
              Your order, {quote.lines.reduce((sum, line) => sum + line.quantity, 0)} items
            </a>
            <span className="font-bold tabular-nums">{formatMad(quote.total)}</span>
          </p>
        )}
        <Field
          label="First name"
          name="name"
          autoComplete="given-name"
          required
          maxLength={60}
          error={state.errors.name}
        />
        <Field
          label="City"
          name="city"
          list="cities"
          autoComplete="address-level2"
          required
          maxLength={60}
          value={city}
          onChange={(e) => setCity(e.target.value)}
          hint="Delivery is free in Fès and Meknès."
          error={state.errors.city}
        />
        <datalist id="cities">
          {CITIES.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        {live && (
          <>
            <Field
              label="Phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              required
              error={state.errors.phone}
              hint="For the courier only."
            />
            <Field
              label="Address"
              name="address"
              autoComplete="street-address"
              required
              error={state.errors.address}
            />
          </>
        )}
        <Field label="Note (optional)" name="note" maxLength={300} error={state.errors.note} />
        {!live && (
          <p className="border-t border-line pt-4 text-sm text-soft">
            <strong className="text-ink">Demonstration store.</strong> No order is processed, so we
            do not ask for a phone number or an address.
          </p>
        )}
      </div>
      <section
        id="order"
        aria-label="Your order"
        className="self-start border-t border-forest pt-5"
      >
        <h2 className="text-xl">Your order</h2>
        {failed && (
          <p role="alert" className="mt-4 text-sm text-danger">
            The prices could not be loaded.{" "}
            <button type="button" onClick={retry} className="font-bold underline">
              Try again
            </button>
          </p>
        )}
        {!quote && !failed && <div className="mt-4 h-24 skeleton" />}
        {quote && (
          <>
            <ul className="mt-4 space-y-2 text-sm">
              {quote.lines.map((line) => (
                <li key={line.key} className="flex justify-between gap-6">
                  <span>
                    {line.quantity} x {line.title}, {line.format}
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {formatMad(line.quantity * line.unitPrice)}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm" aria-live="polite">
              <div className="flex justify-between">
                <dt>Delivery{quote.deliveryFee !== null && ` to ${city.trim()}`}</dt>
                <dd className="tabular-nums">
                  {quote.deliveryFee === null
                    ? "Enter your city"
                    : quote.deliveryFee === 0
                      ? "Free"
                      : formatMad(quote.deliveryFee)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between">
                <dt className="text-base">
                  {quote.deliveryFee === null ? "Subtotal" : "Total, cash on delivery"}
                </dt>
                <dd className="text-xl tabular-nums">{formatMad(quote.total)}</dd>
              </div>
            </dl>
            {quote.problems[0] && (
              <p role="alert" className="mt-4 text-sm text-danger">
                {quote.problems[0].message}
              </p>
            )}
          </>
        )}
        <Button
          type="submit"
          className="mt-6 w-full"
          disabled={pending || !quote || quote.problems.length > 0}
        >
          {pending ? "Preparing your order…" : "Place the order"}
        </Button>
        <p role="alert" className="mt-3 text-sm text-danger">
          {state.message}
        </p>
      </section>
    </form>
  );
}
