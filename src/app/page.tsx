import type { Metadata } from "next";
import Image from "next/image";
import { BlendBottle } from "@/components/blend-bottle";
import { ProductCard } from "@/components/product-card";
import { ButtonLink, CheckStrip, TextLink } from "@/components/ui";
import { formatMad } from "@/core/pricing";
import { loadRecipes, recipeHref } from "@/server/blends";
import { loadPolicies } from "@/server/content";
import { loadCards } from "@/server/knowledge";
import { listProducts } from "@/server/store";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { images: [{ url: "/images/scenes/share.jpg", width: 1200, height: 630 }] },
};

const FEATURED = ["argan", "prickly-pear-seed", "sweet-almond", "rose"];
const STORY = [
  {
    image: "kernels",
    title: "The seed",
    text: "Argan kernels, prickly pear seeds, almonds. The oil can only be as good as what goes into the press.",
  },
  {
    image: "press",
    title: "The press",
    text: "Pressed oils are pressed once, without heat, and never a second time. A second pass gives more oil, and less of what makes it worth using.",
  },
  {
    image: "formats",
    title: "The bottle",
    text: "Amber glass keeps the light out. The label says what is inside, how it was made and where.",
  },
];
const ADVISOR_EXAMPLE = "tea-tree";

export default async function HomePage() {
  const [products, cards] = await Promise.all([listProducts(), loadCards()]);
  const byId = new Map(products.map((p) => [p.id, p]));
  const featured = FEATURED.flatMap((id) => byId.get(id) ?? []);
  const { delivery, returns } = loadPolicies();
  const recipe = loadRecipes()[0]!;
  const parts = recipe.parts.flatMap(({ productId, ml }) => {
    const product = byId.get(productId);
    return product ? [{ product, ml }] : [];
  });
  const precaution = cards[ADVISOR_EXAMPLE]?.en?.precautions.find((line) => /pregnan/i.test(line));
  return (
    <>
      <section className="on-dark relative bg-forest text-ivory md:grid md:min-h-[min(44rem,88svh)] md:items-center">
        <div className="relative h-[52svh] md:absolute md:inset-0 md:h-auto">
          <Image
            src="/images/scenes/hero.webp"
            alt="LEAFY argan and prickly pear seed oils on pale stone"
            fill
            preload
            fetchPriority="high"
            sizes="(min-width: 768px) 100vw, 200vw"
            className="object-cover object-[78%_100%] md:object-[72%_80%]"
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-linear-to-r from-forest from-8% via-forest/70 via-36% to-transparent to-64% max-md:hidden"
          />
        </div>
        <div className="relative shell py-10 md:py-24">
          <h1 className="max-w-[11ch] text-3xl">From soil to oil</h1>
          <p className="mt-5 max-w-md text-mist">
            {products.length} oils from Fès, bottled in amber glass and explained honestly.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/quiz" tone="gold">
              Find your oil
            </ButtonLink>
            <ButtonLink href="/shop" tone="onDark">
              See all oils
            </ButtonLink>
          </div>
        </div>
      </section>

      <section className="shell py-20 md:py-32">
        <div className="grid gap-12 md:grid-cols-[1.25fr_1fr] md:gap-x-20 md:gap-y-28">
          {STORY.map((step, index) => (
            <div key={step.title} className={index === 0 ? "md:row-span-2" : ""}>
              <Image
                src={`/images/scenes/${step.image}.webp`}
                alt=""
                width={1200}
                height={index === 0 ? 1500 : 800}
                sizes="(min-width: 768px) 50vw, 100vw"
                className={`w-full bg-sand object-cover ${index === 0 ? "aspect-4/5" : "aspect-3/2"}`}
              />
              <h2 className="mt-5 text-xl">{step.title}</h2>
              <p className="mt-2 max-w-prose text-soft">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="shell pb-20 md:pb-32">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-t border-forest pt-5">
          <h2 className="text-2xl">Good places to start</h2>
          <TextLink href="/shop" className="py-2">
            All {products.length} oils
          </TextLink>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-7">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="on-dark bg-forest text-ivory">
        <div className="shell grid gap-12 py-20 md:grid-cols-2 md:items-center md:gap-20 md:py-28">
          <div>
            <h2 className="text-2xl md:text-3xl">An advisor that knows its limits</h2>
            <p className="mt-5 max-w-md text-mist">
              Ask in English, French or Arabic. It answers from our own guide, recommends only what
              we sell, and says no when the guide says no.
            </p>
            <ButtonLink href="/advisor" tone="gold" className="mt-8">
              Ask the advisor
            </ButtonLink>
          </div>
          {precaution && (
            <div>
              <p className="ml-auto w-fit max-w-[85%] rounded-md bg-leaf px-5 py-3">
                I am pregnant. Can I use tea tree oil?
              </p>
              <CheckStrip title="Tea tree, precautions in our guide" className="mt-5">
                <p className="text-base font-bold">{precaution}</p>
              </CheckStrip>
              <p className="mt-4 text-sm text-mist">
                The precaution is checked by fixed rules, before any answer is shown.
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="shell grid gap-12 py-20 md:grid-cols-[1fr_1.1fr] md:items-center md:gap-20 md:py-32">
        <div className="bg-sand p-8 md:p-12">
          <BlendBottle
            name={recipe.name}
            className="mx-auto h-96 max-w-full md:h-[34rem]"
            parts={parts.map(({ product, ml }) => ({
              id: product.id,
              name: product.name.en.replace(/ \(.*/, ""),
              ml,
            }))}
            total={parts.reduce((sum, p) => sum + p.ml, 0)}
          />
        </div>
        <div>
          <h2 className="text-2xl md:text-3xl">Your blend, your label</h2>
          <p className="mt-5 max-w-md text-soft">
            Two to four oils, measured to the millilitre. The price follows as you move the sliders,
            and strong oils stop at their limit.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <ButtonLink href="/blend">Make a blend</ButtonLink>
            <TextLink href={recipeHref(recipe)} className="py-2">
              Start from this one
            </TextLink>
          </div>
        </div>
      </section>

      <section className="on-dark grid bg-forest text-ivory md:grid-cols-2">
        <Image
          src="/images/scenes/zellige.webp"
          alt=""
          width={1200}
          height={1200}
          sizes="(min-width: 768px) 50vw, 100vw"
          className="aspect-4/3 size-full object-cover md:aspect-auto md:max-h-[36rem]"
        />
        <div className="self-center px-5 py-16 md:px-16">
          <h2 className="text-2xl md:text-3xl">Made in Fès</h2>
          <p className="mt-5 max-w-md text-mist">
            LEAFY is a small brand in a city of craftspeople, where the tiles on the walls are still
            cut by hand. We pack every order here and bring it to doors in Fès and Meknès for free.
          </p>
          <TextLink href="/delivery" className="mt-6 inline-block py-2">
            How delivery works
          </TextLink>
        </div>
      </section>

      <section className="shell py-20 md:py-28">
        <div className="grid gap-x-12 gap-y-6 border-t border-forest pt-6 md:grid-cols-3">
          {[
            [
              "Free in Fès and Meknès",
              `${formatMad(delivery.flat_fee)} elsewhere in Morocco, free from ${formatMad(delivery.free_from)}. ${delivery.estimate}.`,
            ],
            [
              "Cash on delivery",
              "No card needed. You confirm the order with a WhatsApp message that is written for you.",
            ],
            [`${returns.days} days to return`, "For products you have not opened."],
          ].map(([title, text]) => (
            <div key={title}>
              <h2 className="text-lg">{title}</h2>
              <p className="mt-1 max-w-xs text-sm text-soft">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
