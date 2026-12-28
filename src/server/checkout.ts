import { randomBytes } from "node:crypto";
import { and, eq, gte, sql } from "drizzle-orm";
import { z } from "zod";
import { checkBlend, isBlendFormat, priceBlend } from "@/core/blend";
import { addLine, lineKey, type CartLine } from "@/core/cart";
import { displayName } from "@/core/catalog";
import { deliveryFee } from "@/core/pricing";
import { db } from "@/db/client";
import { orders, variants, type StoredLine } from "@/db/schema";
import { loadPolicies } from "./content";
import { env } from "./env";
import { liveCatalog, listProducts, type StoreProduct } from "./store";

export type PricedLine = StoredLine & {
  key: string;
  image: { productId: string; format: string } | null;
};
export type Quote = {
  lines: PricedLine[];
  /** Lines that can no longer be bought, with the reason. */
  problems: { key: string; message: string }[];
  subtotal: number;
  deliveryFee: number | null;
  total: number;
};

function priceProduct(products: StoreProduct[], line: CartLine & { kind: "product" }) {
  const product = products.find((p) => p.id === line.productId);
  const variant = product?.variants.find((v) => v.format === line.format);
  if (!product || !variant) return "This product is no longer available.";
  if (variant.stock < line.quantity)
    return variant.stock === 0
      ? `${displayName(product)}, ${variant.label}, is out of stock.`
      : `Only ${variant.stock} left of ${displayName(product)}, ${variant.label}.`;
  return {
    productId: product.id,
    title: displayName(product),
    format: variant.label,
    quantity: line.quantity,
    unitPrice: variant.price,
    image: { productId: product.id, format: variant.format },
    ...(env().STORE_MODE === "live"
      ? { taken: { productId: product.id, format: variant.format } }
      : {}),
  };
}

/** Prices always come from the database. The browser sends ids and quantities only. */
export async function quoteCart(cart: CartLine[], city?: string): Promise<Quote> {
  const products = await listProducts();
  const catalog = { ...(await liveCatalog()), products };
  const quote: Quote = { lines: [], problems: [], subtotal: 0, deliveryFee: null, total: 0 };
  // A hand-made cart may name the same item twice.
  for (const line of cart.reduce<CartLine[]>(addLine, [])) {
    const key = lineKey(line);
    if (line.kind === "product") {
      const priced = priceProduct(products, line);
      if (typeof priced === "string") quote.problems.push({ key, message: priced });
      else quote.lines.push({ key, ...priced });
      continue;
    }
    const issue = isBlendFormat(line.format)
      ? checkBlend(catalog, line.parts, line.format)[0]
      : undefined;
    if (issue) {
      quote.problems.push({ key, message: `${line.name}: ${issue.message}` });
      continue;
    }
    quote.lines.push({
      key,
      blend: { name: line.name, parts: line.parts },
      title: `Blend: ${line.name}`,
      format: catalog.formats[line.format].label,
      quantity: line.quantity,
      unitPrice: priceBlend(catalog, line.parts, line.format),
      details: line.parts
        .map((p) => `${displayName(products.find((x) => x.id === p.productId)!)} ${p.ml} ml`)
        .join(", "),
      image: null,
    });
  }
  quote.subtotal = quote.lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);
  if (city?.trim() && quote.lines.length > 0)
    quote.deliveryFee = deliveryFee(loadPolicies(), city, quote.subtotal);
  quote.total = quote.subtotal + (quote.deliveryFee ?? 0);
  return quote;
}

const text = (max: number) => z.string().trim().max(max);

export const CustomerSchema = z.object({
  name: text(60).min(1, "Enter the name for this order."),
  city: text(60).min(2, "Enter your city, so that we can work out the delivery."),
  note: text(300),
  phone: text(20),
  address: text(200),
});
export type Customer = z.infer<typeof CustomerSchema>;

/** Phone and address are needed for a real delivery only. */
export function customerErrors(
  customer: Customer,
  live: boolean,
): Partial<Record<keyof Customer, string>> {
  if (!live) return {};
  return {
    ...(/^\+?[\d\s().-]{9,}$/.test(customer.phone)
      ? {}
      : { phone: "Enter a phone number for the delivery." }),
    ...(customer.address.length >= 5 ? {} : { address: "Enter the delivery address." }),
  };
}

const toStoredLine = (line: PricedLine): StoredLine => ({
  productId: line.productId,
  blend: line.blend,
  title: line.title,
  format: line.format,
  quantity: line.quantity,
  unitPrice: line.unitPrice,
  details: line.details,
  taken: line.taken,
});

const FIRST_ORDER_NUMBER = 1000;
class StockChanged extends Error {}

export async function createOrder(
  cart: CartLine[],
  customer: Customer,
): Promise<{ token: string } | { quote: Quote }> {
  try {
    return await writeOrder(cart, customer);
  } catch (error) {
    if (!(error instanceof StockChanged)) throw error;
    // Someone else bought the last bottle a moment ago: say what is left.
    return { quote: await quoteCart(cart, customer.city) };
  }
}

async function writeOrder(
  cart: CartLine[],
  customer: Customer,
): Promise<{ token: string } | { quote: Quote }> {
  const live = env().STORE_MODE === "live";
  const quote = await quoteCart(cart, customer.city);
  if (quote.problems.length > 0 || quote.lines.length === 0) return { quote };
  const token = randomBytes(16).toString("hex");
  await db().transaction(async (tx) => {
    if (live) {
      for (const { taken: item, quantity } of quote.lines) {
        if (!item) continue;
        const taken = await tx
          .update(variants)
          .set({ stock: sql`${variants.stock} - ${quantity}` })
          .where(
            and(
              eq(variants.productId, item.productId),
              eq(variants.format, item.format),
              gte(variants.stock, quantity),
            ),
          )
          .returning({ id: variants.id });
        if (taken.length === 0) throw new StockChanged();
      }
    }
    // Serialises numbering, so that two orders never share a number.
    await tx.execute(sql`SELECT pg_advisory_xact_lock(1001)`);
    const [last] = await tx
      .select({
        value: sql<number>`coalesce(max(substring(number from 3)::int), ${FIRST_ORDER_NUMBER})::int`,
      })
      .from(orders);
    await tx.insert(orders).values({
      number: `L-${last!.value + 1}`,
      token,
      customerName: customer.name,
      city: customer.city,
      note: customer.note || null,
      phone: live ? customer.phone : null,
      address: live ? customer.address : null,
      lines: quote.lines.map(toStoredLine),
      subtotal: quote.subtotal,
      deliveryFee: quote.deliveryFee ?? 0,
      total: quote.total,
    });
  });
  return { token };
}

export async function findOrder(token: string) {
  if (!/^[0-9a-f]{32}$/.test(token)) return undefined;
  const [order] = await db().select().from(orders).where(eq(orders.token, token));
  return order;
}
