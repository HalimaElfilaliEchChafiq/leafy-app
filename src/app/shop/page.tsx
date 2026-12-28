import type { Metadata } from "next";
import { Suspense } from "react";
import { Catalogue } from "@/components/catalogue";
import { PageHeading } from "@/components/ui";
import type { FormatId } from "@/core/catalog";
import { loadCatalogFile } from "@/server/content";
import { listProducts } from "@/server/store";

export const metadata: Metadata = {
  title: "All oils",
  description: "Pressed, infused and essential oils from Fès. Filter by need, kind and format.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage() {
  const products = await listProducts();
  const formats = Object.fromEntries(
    Object.entries(loadCatalogFile().formats).map(([id, format]) => [id, format.label]),
  ) as Record<FormatId, string>;
  return (
    <>
      <PageHeading title="All oils">
        <p>
          {products.length} oils. Most are pressed once, cold. Infused and essential oils are marked
          as such, because they are made differently and used differently.
        </p>
      </PageHeading>
      <Suspense>
        <Catalogue products={products} formats={formats} />
      </Suspense>
    </>
  );
}
