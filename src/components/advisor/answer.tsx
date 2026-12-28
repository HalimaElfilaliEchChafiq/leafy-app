import Link from "next/link";
import type { ProductSummary } from "@/server/advisor/cards";
import type { Answer } from "@/server/advisor/pipeline";
import { RecommendationCard } from "../recommendation";

const LABELS = {
  en: {
    precautions: "From our guide, word for word",
    sources: "Sources",
    source: "Source",
    guide: "our guide",
    none: "Our guide has no information about this oil for your situation.",
  },
  fr: {
    precautions: "Extrait de notre guide, mot pour mot",
    sources: "Sources",
    source: "Source",
    guide: "notre guide",
    none: "Notre guide n'a pas d'information sur cette huile pour votre situation.",
  },
  ar: {
    precautions: "من دليلنا، حرفيًا",
    sources: "المصادر",
    source: "المصدر",
    guide: "دليلنا",
    none: "لا توجد في دليلنا معلومات عن هذا الزيت في حالتك.",
  },
} as const;

export function AnswerView({ answer, products }: { answer: Answer; products: ProductSummary[] }) {
  const { lang } = answer;
  const say = LABELS[lang];
  // A recommended oil already carries its own source.
  const shown = new Set(answer.products.map((p) => p.id));
  const sources = answer.sources.filter(
    (s, i, all) =>
      !shown.has(s.slug) && all.findIndex((x) => x.slug === s.slug && x.lang === s.lang) === i,
  );
  return (
    <div
      lang={lang}
      dir={lang === "ar" ? "rtl" : "ltr"}
      data-testid="answer"
      className="animate-[rise_240ms_var(--ease-out)] border-s border-forest ps-5"
    >
      {answer.text.split("\n").map((line, i) => (
        <p key={i} className="mb-2 last:mb-0">
          {line}
        </p>
      ))}
      {answer.precautions.length > 0 && (
        <figure className="mt-4 border-s-4 border-warning-line bg-warning-ground px-4 py-3">
          <figcaption className="text-xs font-bold text-warning">{say.precautions}</figcaption>
          {answer.precautions.map((p) => (
            <blockquote
              key={p.slug + p.text}
              lang={p.lang}
              dir="auto"
              className="mt-1.5 text-sm font-bold"
            >
              {p.text}
            </blockquote>
          ))}
        </figure>
      )}
      {answer.professional && <p className="mt-4 font-bold">{answer.professional}</p>}
      {answer.products.length > 0 && (
        <div className="mt-5">
          {answer.products.map((p, i) => {
            const product = products.find((x) => x.id === p.id);
            return (
              product && (
                <RecommendationCard
                  key={p.id}
                  product={product}
                  lead={i === 0 && answer.products.length > 1}
                  reason={p.reason}
                  lang={lang}
                  source={{
                    href: `/guide/${lang}/${p.id}`,
                    label: `${say.source}: ${product.name}, ${say.guide}`,
                  }}
                  notes={[
                    ...p.precautions.map((x) => x.text),
                    ...(answer.situations.length > 0 && p.status === "no-information"
                      ? [say.none]
                      : []),
                  ]}
                />
              )
            );
          })}
        </div>
      )}
      {sources.length > 0 && (
        <p className="mt-4 text-xs text-soft">
          {say.sources}:{" "}
          {sources.map((s, i) => (
            <span key={s.lang + s.slug}>
              {i > 0 && ", "}
              <Link
                href={`/guide/${s.lang}/${s.slug}`}
                lang={s.lang}
                className="inline-block py-1 text-gold-ink underline underline-offset-4"
              >
                {s.heading}
              </Link>
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
