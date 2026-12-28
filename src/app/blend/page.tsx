import type { Metadata } from "next";
import { BlendBuilder, type BlendStart } from "@/components/blend-builder";
import { PageHeading } from "@/components/ui";
import { isBlendFormat, MAX_OILS } from "@/core/blend";
import { BLEND_NAME_LENGTH } from "@/core/cart";
import type { Catalog, FormatId } from "@/core/catalog";
import { liveCatalog } from "@/server/store";

export const metadata: Metadata = {
  title: "Blend builder",
  description: "Choose two to four oils, set the volumes and name your own bottle.",
  alternates: { canonical: "/blend" },
};

type Query = Record<string, string | string[] | undefined>;

/** Reads a recipe from the address. Unknown oils and volumes are ignored. */
function startFrom(query: Query, catalog: Catalog): BlendStart {
  const text = (key: string) => (typeof query[key] === "string" ? query[key] : "");
  const format = text("format") as FormatId;
  const parts = text("oils")
    .split(",")
    .map((part) => part.split(":"))
    .map(([productId = "", ml]) => ({ productId, ml: Math.max(0, Number(ml) || 0) }))
    .filter(
      (p, i, all) =>
        catalog.products.some((x) => x.id === p.productId) &&
        all.findIndex((x) => x.productId === p.productId) === i,
    )
    .slice(0, MAX_OILS);
  return {
    name: text("name").slice(0, BLEND_NAME_LENGTH) || "My blend",
    format: isBlendFormat(format) ? format : "classic-50",
    parts,
  };
}

export default async function BlendPage({ searchParams }: { searchParams: Promise<Query> }) {
  const [query, catalog] = await Promise.all([searchParams, liveCatalog()]);
  return (
    <>
      <PageHeading title="Make your own blend">
        <p>
          Two to four oils, one bottle, your name on the label. Each strong oil has a limit, and the
          builder keeps to it.
        </p>
      </PageHeading>
      <BlendBuilder catalog={catalog} start={startFrom(query, catalog)} />
    </>
  );
}
