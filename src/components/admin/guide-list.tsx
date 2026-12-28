"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Language } from "@/core/catalog";
import type { SectionKind } from "@/core/kb";
import { fold } from "@/core/text";

type Section = {
  id: number;
  lang: Language;
  kind: SectionKind;
  title: string;
  edited: string | null;
};
const LANGUAGE_TABS = [
  ["en", "English"],
  ["fr", "French"],
  ["ar", "Arabic"],
] as const;
const KIND_NAMES: Record<SectionKind, string> = { card: "Oil", section: "Brand", faq: "Question" };

export function GuideList({ sections }: { sections: Section[] }) {
  const [lang, setLang] = useState<Language>("en");
  const [query, setQuery] = useState("");
  const shown = useMemo(
    () => sections.filter((s) => s.lang === lang && fold(s.title).includes(fold(query))),
    [sections, lang, query],
  );
  return (
    <div className="max-w-5xl">
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <input
          type="search"
          aria-label="Search the guide"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search the guide"
          className="field w-64 placeholder:text-soft"
        />
        <div role="group" aria-label="Language" className="flex">
          {LANGUAGE_TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={lang === id}
              onClick={() => setLang(id)}
              className="min-h-11 border-b-2 border-transparent px-3 text-sm aria-pressed:border-forest aria-pressed:font-bold"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div
        aria-hidden
        className="mt-4 grid grid-cols-[5rem_1fr_auto] gap-4 border-b border-forest pb-2 text-sm font-bold"
      >
        <span>Type</span>
        <span>Text</span>
        <span>Edited</span>
      </div>
      <ul className="text-sm">
        {shown.map((s) => (
          <li
            key={s.id}
            className="relative grid min-h-10 grid-cols-[5rem_1fr_auto] items-center gap-4 border-b border-line hover:bg-ivory"
          >
            <span className="text-soft">{KIND_NAMES[s.kind]}</span>
            <Link
              href={`/admin/guide/${s.id}`}
              lang={s.lang}
              dir="auto"
              className="py-2 font-bold after:absolute after:inset-0"
            >
              {s.title}
            </Link>
            <span className="text-soft tabular-nums">
              {s.edited ?? <span aria-label="Not edited">-</span>}
            </span>
          </li>
        ))}
      </ul>
      {shown.length === 0 && <p className="py-10 text-soft">No text matches this search.</p>}
    </div>
  );
}
