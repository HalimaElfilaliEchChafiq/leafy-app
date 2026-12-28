import type { MetadataRoute } from "next";
import { env } from "@/server/env";
import { listProducts } from "@/server/store";

/** Read on request: the address and the products are known only at run time. */
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = env().SITE_URL;
  const products = await listProducts();
  return [
    "",
    "/shop",
    "/blend",
    "/quiz",
    "/advisor",
    "/delivery",
    ...products.map((p) => `/oils/${p.id}`),
  ].map((path) => ({ url: site + path }));
}
