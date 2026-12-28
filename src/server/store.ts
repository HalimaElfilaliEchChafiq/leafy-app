import { and, asc, eq } from "drizzle-orm";
import { ProductSchema, type Catalog, type FormatId, type Product } from "@/core/catalog";
import { formatMad } from "@/core/pricing";
import { db } from "@/db/client";
import { advisorCache, products, variants } from "@/db/schema";
import { loadCatalogFile } from "./content";

export type Variant = {
  format: FormatId;
  label: string;
  volumeMl: number;
  price: number;
  stock: number;
};
export type StoreProduct = Product & { variants: Variant[]; active: boolean };

export async function listProducts(
  options: { includeInactive?: boolean } = {},
): Promise<StoreProduct[]> {
  const { formats } = loadCatalogFile();
  const [rows, prices] = await Promise.all([
    db().select().from(products).orderBy(asc(products.position)),
    db().select().from(variants).orderBy(asc(variants.id)),
  ]);
  return rows
    .filter((r) => options.includeInactive || r.active)
    .map((row) => ({
      ...ProductSchema.parse({ ...row.details, id: row.id, per_ml: row.perMl }),
      active: row.active,
      variants: prices
        .filter((v) => v.productId === row.id)
        .map((v) => ({
          format: v.format,
          label: formats[v.format].label,
          volumeMl: formats[v.format].volume_ml,
          price: v.price,
          stock: v.stock,
        })),
    }));
}

export async function getProduct(id: string): Promise<StoreProduct | undefined> {
  return (await listProducts()).find((p) => p.id === id);
}

/** Catalogue rules from the file, products from the database. */
export async function liveCatalog(): Promise<Catalog> {
  return { ...loadCatalogFile(), products: await listProducts() };
}

export function priceLine(product: StoreProduct): string {
  return product.variants.map((v) => `${v.label}: ${formatMad(v.price)}`).join(", ");
}

export type VariantChange = "saved" | "missing" | "stock-changed";

/** Stock is written only when the admin changed it, and only from the value they saw. */
export async function updateVariant(
  productId: string,
  format: FormatId,
  change: { price: number; stock: number; seenStock: number },
): Promise<VariantChange> {
  const one = and(eq(variants.productId, productId), eq(variants.format, format));
  const { price, stock, seenStock } = change;
  const updated =
    stock === seenStock
      ? await db().update(variants).set({ price }).where(one).returning()
      : await db()
          .update(variants)
          .set({ price, stock })
          .where(and(one, eq(variants.stock, seenStock)))
          .returning();
  if (updated.length === 0) {
    const [existing] = await db().select({ id: variants.id }).from(variants).where(one);
    return existing ? "stock-changed" : "missing";
  }
  // A cached answer may quote the previous price.
  await db().delete(advisorCache);
  return "saved";
}

export async function setOnSale(productId: string, active: boolean): Promise<boolean> {
  const updated = await db()
    .update(products)
    .set({ active })
    .where(eq(products.id, productId))
    .returning({ id: products.id });
  await db().delete(advisorCache);
  return updated.length === 1;
}
