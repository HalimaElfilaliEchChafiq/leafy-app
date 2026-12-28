"use client";

import { Search, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { startTransition, useDeferredValue, useMemo, useOptimistic, useState } from "react";
import {
  CONCERNS,
  FORMAT_IDS,
  KIND_LABELS,
  type Concern,
  type FormatId,
  type Product,
} from "@/core/catalog";
import { filterProducts, searchProducts } from "@/core/search";
import type { StoreProduct } from "@/server/store";
import { ProductCard } from "./product-card";
import { Button } from "./ui";

const AREAS = [
  { title: "Hair", areas: ["hair"] },
  { title: "Skin", areas: ["skin"] },
  { title: "Beard, nails, body", areas: ["beard", "nails", "body"] },
];
const KINDS = Object.keys(KIND_LABELS) as Product["kind"][];
const ABOVE_THE_FOLD = 4;

type Props = { products: StoreProduct[]; formats: Record<FormatId, string> };

function Choice({
  name,
  checked,
  label,
  onChange,
}: {
  name: string;
  checked: boolean;
  label: string;
  onChange: () => void;
}) {
  return (
    <label className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm">
      <input
        type="checkbox"
        name={name}
        checked={checked}
        onChange={onChange}
        className="size-4 accent-forest"
      />
      {label}
    </label>
  );
}

export function Catalogue({ products, formats }: Props) {
  const address = useSearchParams().toString();
  // The box ticks at once, and the address follows.
  const [current, setCurrent] = useOptimistic(address);
  const params = useMemo(() => new URLSearchParams(current), [current]);
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [open, setOpen] = useState(false);
  const deferred = useDeferredValue(query);

  const filters = useMemo(
    () => ({
      concerns: params.getAll("need").filter((c): c is Concern => c in CONCERNS),
      formats: params
        .getAll("format")
        .filter((f): f is FormatId => (FORMAT_IDS as readonly string[]).includes(f)),
      kinds: params.getAll("kind").filter((k): k is Product["kind"] => k in KIND_LABELS),
    }),
    [params],
  );
  const shown = useMemo(
    () => searchProducts(filterProducts(products, filters), deferred),
    [products, filters, deferred],
  );
  const active = [
    ...filters.concerns.map((value) => ({ key: "need", value, label: CONCERNS[value].label })),
    ...filters.kinds.map((value) => ({ key: "kind", value, label: KIND_LABELS[value] })),
    ...filters.formats.map((value) => ({ key: "format", value, label: formats[value] })),
  ];

  // Filters live in the address, so a filtered list can be shared. The list is already in the
  // browser: the address changes without a server request, and two fast clicks both count.
  const show = (next: string) =>
    startTransition(() => {
      setCurrent(next);
      window.history.replaceState(null, "", next ? `/shop?${next}` : "/shop");
    });
  const toggle = (key: string, value: string) => {
    const next = new URLSearchParams(window.location.search);
    const values = next.getAll(key);
    next.delete(key);
    (values.includes(value) ? values.filter((v) => v !== value) : [...values, value]).forEach((v) =>
      next.append(key, v),
    );
    show(next.toString());
  };
  const reset = () => {
    setQuery("");
    show("");
  };

  return (
    <div className="shell grid gap-8 pb-24 lg:grid-cols-[15rem_1fr] lg:gap-14">
      <div>
        <label className="relative block">
          <span className="sr-only">Search the oils</span>
          <Search
            aria-hidden
            strokeWidth={1.5}
            className="absolute top-3.5 left-3 size-4.5 text-soft"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Argan, jojoba, dry hair"
            className="field pl-10 placeholder:text-soft"
          />
        </label>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="filters"
          onClick={() => setOpen(!open)}
          className="mt-3 min-h-11 text-sm font-bold underline underline-offset-4 lg:hidden"
        >
          {open ? "Hide filters" : `Filters${active.length ? ` (${active.length})` : ""}`}
        </button>
        <div
          id="filters"
          className={`${open ? "block" : "hidden"} mt-4 space-y-6 lg:mt-8 lg:block`}
        >
          {AREAS.map(({ title, areas }) => (
            <fieldset key={title}>
              <legend className="mb-1 text-sm font-bold">{title}</legend>
              {(Object.keys(CONCERNS) as Concern[])
                .filter((c) => areas.includes(CONCERNS[c].area))
                .map((c) => (
                  <Choice
                    key={c}
                    name="need"
                    label={CONCERNS[c].label}
                    checked={filters.concerns.includes(c)}
                    onChange={() => toggle("need", c)}
                  />
                ))}
            </fieldset>
          ))}
          <fieldset>
            <legend className="mb-1 text-sm font-bold">Kind</legend>
            {KINDS.map((k) => (
              <Choice
                key={k}
                name="kind"
                label={KIND_LABELS[k]}
                checked={filters.kinds.includes(k)}
                onChange={() => toggle("kind", k)}
              />
            ))}
          </fieldset>
          <fieldset>
            <legend className="mb-1 text-sm font-bold">Format</legend>
            {FORMAT_IDS.map((f) => (
              <Choice
                key={f}
                name="format"
                label={formats[f]}
                checked={filters.formats.includes(f)}
                onChange={() => toggle("format", f)}
              />
            ))}
          </fieldset>
        </div>
      </div>

      <section aria-labelledby="oils-heading">
        <h2 id="oils-heading" className="sr-only">
          Oils
        </h2>
        <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2 border-b border-line pb-3">
          <p role="status" className="text-sm text-soft">
            {shown.length} of {products.length} oils
          </p>
          {active.map((f) => (
            <button
              key={f.key + f.value}
              type="button"
              onClick={() => toggle(f.key, f.value)}
              aria-label={`Remove filter: ${f.label}`}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-sm bg-sand px-3 text-sm hover:bg-line"
            >
              {f.label}
              <X aria-hidden strokeWidth={1.75} className="size-3.5" />
            </button>
          ))}
        </div>
        {shown.length === 0 ? (
          <div className="max-w-md py-16">
            <h2 className="text-xl">No oil matches</h2>
            <p className="mt-3 text-soft">
              Try fewer filters, or describe what you need to the advisor.
            </p>
            <Button className="mt-6" onClick={reset}>
              Show all oils
            </Button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 md:gap-x-7 md:gap-y-14 xl:grid-cols-4">
            {shown.map((product, index) => (
              <ProductCard key={product.id} product={product} priority={index < ABOVE_THE_FOLD} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
