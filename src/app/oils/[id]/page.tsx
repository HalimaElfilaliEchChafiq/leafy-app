import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductBuy } from "@/components/product-buy";
import { CheckStrip, TextLink } from "@/components/ui";
import { CONCERNS, displayName, KIND_LABELS } from "@/core/catalog";
import { generalPrecautions } from "@/core/safety";
import { formatMad } from "@/core/pricing";
import { INGREDIENT_IMAGES, productImage } from "@/lib/images";
import { loadRecipes, recipeHref } from "@/server/blends";
import { loadPolicies } from "@/server/content";
import { env } from "@/server/env";
import { loadCards, sectionsFor } from "@/server/knowledge";
import { getProduct, type StoreProduct } from "@/server/store";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).id);
  if (!product) return {};
  return {
    title: displayName(product),
    description: `${product.tagline} ${KIND_LABELS[product.kind]}, ${product.latin}.`,
    alternates: { canonical: `/oils/${product.id}` },
    openGraph: { images: [{ url: `/images/share/${product.id}.jpg`, width: 1200, height: 630 }] },
  };
}

function structuredData(product: StoreProduct) {
  const site = env().SITE_URL;
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: displayName(product),
    description: product.tagline,
    brand: { "@type": "Brand", name: "LEAFY" },
    image: product.variants.map((v) => site + productImage(product.id, v.format)),
    offers: product.variants.map((v) => ({
      "@type": "Offer",
      name: v.label,
      sku: `${product.id}-${v.format}`,
      price: v.price,
      priceCurrency: "MAD",
      url: `${site}/oils/${product.id}`,
      availability: `https://schema.org/${v.stock > 0 ? "InStock" : "OutOfStock"}`,
    })),
  };
}

function Facts({ title, lines }: { title: string; lines: string[] }) {
  if (lines.length === 0) return null;
  return (
    <div className="border-t border-line py-6">
      <h2 className="font-sans text-sm font-bold">{title}</h2>
      <ul className="mt-2 space-y-1.5 text-soft">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}

/** Short entries such as "Dry" and "Mature" read better as one line. */
const inOneLine = (lines: string[] = []) =>
  lines.length > 0 && lines.every((l) => l.length < 24)
    ? [lines.map((l, i) => (i === 0 ? l : l.toLowerCase()).replace(/\.$/, "")).join(", ")]
    : lines;

const INGREDIENT_NOTE = {
  pressed: "One ingredient, pressed once without heat. Nothing is added.",
  infused: "Plant material steeped in a vegetable oil. No colour or perfume is added.",
  essential: "Concentrated essential oil. Always dilute it in a base oil before use.",
} as const;

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const [product, cards, sections] = await Promise.all([
    getProduct(id),
    loadCards(),
    sectionsFor("section-4", "en"),
  ]);
  if (!product) notFound();
  const card = cards[id]?.en;
  const { delivery } = loadPolicies();
  const name = displayName(product);
  const ingredient = INGREDIENT_IMAGES[id];
  const recipes = loadRecipes().filter((r) => r.parts.some((p) => p.productId === id));
  const general = generalPrecautions(sections[0]?.body ?? "");
  const data = JSON.stringify(structuredData(product)).replace(/</g, "\\u003c");
  return (
    <div className="shell pt-0 pb-24 lg:pt-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: data }} />
      <ProductBuy
        id={id}
        name={name}
        variants={product.variants}
        delivery={`Free delivery in ${delivery.free_cities.join(" and ")}. Elsewhere in Morocco ${formatMad(delivery.flat_fee)}, free from ${formatMad(delivery.free_from)}. ${delivery.estimate}.`}
      >
        <p className="text-sm text-gold-ink">{KIND_LABELS[product.kind]}</p>
        <h1 className="mt-1 text-2xl lg:text-3xl">{name}</h1>
        <p lang="la" className="mt-2 font-display text-lg text-soft italic">
          {product.latin}
        </p>
        <p className="mt-5 max-w-lg">{product.tagline}</p>
        <a
          href="#precautions"
          className="mt-3 inline-block py-1 text-sm underline decoration-line underline-offset-4"
        >
          Read the precautions first
        </a>
      </ProductBuy>

      <div className="mt-16 grid gap-10 lg:mt-24 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
        <div>
          <h2 className="text-xl">Where it comes from</h2>
          <p className="mt-4 max-w-prose text-soft">{product.origin}</p>
          {ingredient && (
            <Image
              src={ingredient}
              alt={`The raw ingredient of ${name.toLowerCase()}`}
              width={1024}
              height={1024}
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="mt-6 aspect-3/2 w-full bg-sand object-cover"
            />
          )}
          <dl className="mt-8 border-t border-line pt-6">
            <dt className="text-sm font-bold">Ingredients</dt>
            <dd className="mt-2 text-soft">
              <span lang="la" className="italic">
                {product.latin}
              </span>
              {card &&
                card.plant.length > 0 &&
                `, ${card.plant.join(" ").replace(/\.$/, "").toLowerCase()}`}
              . {INGREDIENT_NOTE[product.kind]}
            </dd>
          </dl>
          <section id="precautions" aria-labelledby="precautions-title" className="mt-8">
            <h2 id="precautions-title" className="text-xl">
              Precautions
            </h2>
            <CheckStrip title={`For ${name.toLowerCase()}`} className="mt-4">
              <ul className="space-y-2">
                {(card?.precautions ?? []).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </CheckStrip>
            <details className="mt-4 border-b border-line pb-4 text-sm">
              <summary className="disclosure min-h-11 py-2.5 font-bold">For every oil</summary>
              <ul className="space-y-1.5 text-soft">
                {general.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </details>
            <p className="mt-4 text-sm">
              <TextLink href={`/guide/en/${id}`}>Read the full guide page</TextLink>
            </p>
          </section>
        </div>
        <div>
          <h2 className="mb-5 text-xl">How to use it</h2>
          <Facts title="Uses" lines={card?.uses ?? []} />
          <Facts title="What it does" lines={card?.properties ?? []} />
          <div className="grid gap-x-8 sm:grid-cols-2">
            <Facts title="Skin" lines={inOneLine(card?.skin)} />
            <Facts title="Hair" lines={inOneLine(card?.hair)} />
          </div>
          <div className="border-t border-line py-6">
            <h2 className="font-sans text-sm font-bold">Often chosen for</h2>
            <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
              {product.concerns.map((c) => (
                <TextLink key={c} href={`/shop?need=${c}`} className="py-1">
                  {CONCERNS[c].label}
                </TextLink>
              ))}
            </p>
          </div>
        </div>
      </div>

      {recipes.length > 0 && (
        <section className="mt-16 border-t border-forest pt-8">
          <h2 className="text-xl">Blends with this oil</h2>
          <ul className="mt-4">
            {recipes.map((recipe) => (
              <li key={recipe.name} className="border-b border-line">
                <Link
                  href={recipeHref(recipe)}
                  className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 py-4 transition-colors hover:text-moss"
                >
                  <span className="font-display text-lg">{recipe.name}</span>
                  <span className="text-sm text-soft">{recipe.note}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
