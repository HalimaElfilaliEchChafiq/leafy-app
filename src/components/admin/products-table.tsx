"use client";

import Image from "next/image";
import { useActionState, useMemo, useState } from "react";
import { displayName, KIND_LABELS } from "@/core/catalog";
import { searchProducts } from "@/core/search";
import { productImage } from "@/lib/images";
import { saveVariantAction, setOnSaleAction } from "@/server/admin-actions";
import type { StoreProduct, Variant } from "@/server/store";

const LOW_STOCK = 5;
const COLUMNS = "lg:grid-cols-[minmax(10rem,1.4fr)_1fr_1fr_1fr]";
const CELL = "w-20 rounded-md border border-line bg-paper px-2 py-1.5 text-right tabular-nums";

function VariantForm({ product, variant }: { product: StoreProduct; variant: Variant }) {
  const [state, action, pending] = useActionState(saveVariantAction, {});
  const [price, setPrice] = useState(String(variant.price));
  const [stock, setStock] = useState(String(variant.stock));
  const [seen, setSeen] = useState(variant);
  // A saved value, or an order that took stock, arrives as a new variant.
  if (seen.price !== variant.price || seen.stock !== variant.stock) {
    setSeen(variant);
    setPrice(String(variant.price));
    setStock(String(variant.stock));
  }
  const name = `${displayName(product)}, ${variant.label}`;
  const changed = price !== String(variant.price) || stock !== String(variant.stock);
  const low = variant.stock <= LOW_STOCK;
  return (
    <form
      action={action}
      className={`grid min-h-11 grid-cols-2 items-center gap-x-4 gap-y-1 py-0.5 ${COLUMNS}`}
    >
      <input type="hidden" name="productId" value={product.id} />
      <input type="hidden" name="format" value={variant.format} />
      <input type="hidden" name="seenStock" value={variant.stock} />
      <span className="max-lg:col-span-2">{variant.label}</span>
      <label className="flex items-center gap-2">
        <input
          name="price"
          type="number"
          min={1}
          inputMode="numeric"
          required
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          aria-label={`Price of ${name}`}
          className={CELL}
        />
        MAD
      </label>
      <label className="flex items-center gap-2">
        <input
          name="stock"
          type="number"
          min={0}
          inputMode="numeric"
          required
          value={stock}
          onChange={(e) => setStock(e.target.value)}
          aria-label={`Stock of ${name}`}
          className={CELL}
        />
        {low && <span className="font-bold text-warning">Low</span>}
      </label>
      <span className="flex items-center gap-3">
        {(changed || pending) && (
          <button
            type="submit"
            disabled={pending}
            aria-label={`Save ${name}`}
            className="min-h-9 rounded-sm bg-forest px-4 font-bold text-ivory transition-colors hover:bg-leaf disabled:opacity-50"
          >
            Save
          </button>
        )}
        <span role="status" className={state.error ? "text-danger" : "text-success"}>
          {pending || (changed && !state.error) ? "" : (state.error ?? state.ok)}
        </span>
      </span>
    </form>
  );
}

function OnSaleForm({ product }: { product: StoreProduct }) {
  const [state, action, pending] = useActionState(setOnSaleAction, {});
  const name = displayName(product);
  return (
    <form action={action}>
      <input type="hidden" name="productId" value={product.id} />
      <input type="hidden" name="active" value={product.active ? "no" : "yes"} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`${product.active ? "Take" : "Put"} ${name} ${product.active ? "off sale" : "on sale"}`}
        className="min-h-9 underline decoration-line underline-offset-4 hover:decoration-current disabled:opacity-50"
      >
        {product.active ? "Take off sale" : "Put on sale"}
      </button>
      <span role="status" className="sr-only">
        {state.error ?? state.ok}
      </span>
    </form>
  );
}

export function ProductsTable({ products }: { products: StoreProduct[] }) {
  const [query, setQuery] = useState("");
  const shown = useMemo(() => searchProducts(products, query), [products, query]);
  return (
    <div className="max-w-7xl">
      <label className="mt-6 block">
        <span className="sr-only">Search products</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products"
          className="field w-64 placeholder:text-soft"
        />
      </label>
      <div
        aria-hidden
        className="mt-4 hidden gap-x-6 border-b border-forest pb-2 text-sm font-bold lg:grid lg:grid-cols-[17rem_1fr]"
      >
        <span>Product</span>
        <div className={`grid gap-x-4 ${COLUMNS}`}>
          <span>Format</span>
          <span>Price</span>
          <span>Stock</span>
        </div>
      </div>
      <ul className="text-sm max-lg:mt-4 max-lg:border-t max-lg:border-forest">
        {shown.map((product) => (
          <li
            key={product.id}
            className="grid gap-x-6 gap-y-2 border-b border-line py-2 lg:grid-cols-[17rem_1fr]"
          >
            <div className="flex items-start gap-3">
              <Image
                src={productImage(product.id, product.variants[0]!.format)}
                alt=""
                width={56}
                height={56}
                sizes="56px"
                className="size-14 bg-sand object-contain"
              />
              <div>
                <h2 className="font-sans text-sm font-bold">{displayName(product)}</h2>
                <p className="text-soft">
                  {KIND_LABELS[product.kind]}
                  {!product.active && <strong className="text-warning">, not on sale</strong>}
                </p>
                <OnSaleForm product={product} />
              </div>
            </div>
            <div>
              {product.variants.map((variant) => (
                <VariantForm key={variant.format} product={product} variant={variant} />
              ))}
            </div>
          </li>
        ))}
      </ul>
      {shown.length === 0 && <p className="py-10 text-soft">No product matches this search.</p>}
    </div>
  );
}
