import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GuideText } from "@/components/guide-text";
import { LANGUAGES, type Language } from "@/core/catalog";
import { sectionsFor } from "@/server/knowledge";
import { getProduct } from "@/server/store";

type Props = { params: Promise<{ lang: string; slug: string }> };
const NAMES: Record<Language, string> = { en: "English", fr: "French", ar: "Arabic" };
const isLanguage = (value: string): value is Language =>
  (LANGUAGES as readonly string[]).includes(value);

async function load({ params }: Props) {
  const { lang, slug } = await params;
  if (!isLanguage(lang)) notFound();
  const [section] = await sectionsFor(slug, lang);
  if (!section) notFound();
  return section;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const section = await load(props);
  return {
    title: section.title,
    alternates: { canonical: `/guide/${section.lang}/${section.slug}` },
  };
}

export default async function GuidePage(props: Props) {
  const section = await load(props);
  const product = section.kind === "card" ? await getProduct(section.slug) : undefined;
  return (
    <div className="shell max-w-4xl pt-10 pb-24 md:pt-16">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-3 text-sm">
        <p className="text-soft">
          LEAFY guide, updated{" "}
          {section.updatedAt.toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
        <nav aria-label="Language" className="flex gap-1">
          {LANGUAGES.map((lang) => (
            <Link
              key={lang}
              href={`/guide/${lang}/${section.slug}`}
              aria-current={lang === section.lang ? "page" : undefined}
              className="px-2.5 py-1.5 underline-offset-4 hover:underline aria-[current=page]:font-bold aria-[current=page]:underline"
            >
              {NAMES[lang]}
            </Link>
          ))}
        </nav>
      </div>
      <article lang={section.lang} dir={section.lang === "ar" ? "rtl" : "ltr"} className="mt-10">
        <h1 className="text-2xl">{section.title}</h1>
        <GuideText body={section.body} />
      </article>
      {product && (
        <p className="mt-12">
          <Link href={`/oils/${product.id}`} className="font-bold underline underline-offset-4">
            See this oil in the shop
          </Link>
        </p>
      )}
    </div>
  );
}
