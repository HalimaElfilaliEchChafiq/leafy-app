"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import type { Language } from "@/core/catalog";
import { saveSectionAction, type FormState } from "@/server/admin-actions";
import { GuideText } from "../guide-text";
import { Button } from "../ui";

type Props = { id: number; lang: Language; body: string; href: string };

export function SectionForm({ id, lang, body, href }: Props) {
  // Controlled, so that saving keeps the text and the place where the owner was typing.
  const [text, setText] = useState(body);
  const [state, action, pending] = useActionState<FormState, FormData>(saveSectionAction, {});
  const unsaved = text !== body;
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);
  return (
    <form action={action} className="mt-6 grid gap-x-12 gap-y-6 xl:grid-cols-2">
      <input type="hidden" name="id" value={id} />
      <div>
        <label htmlFor="body" className="text-sm font-bold">
          Text
        </label>
        <textarea
          id="body"
          name="body"
          lang={lang}
          dir={lang === "ar" ? "rtl" : "ltr"}
          rows={24}
          value={text}
          onChange={(e) => setText(e.target.value)}
          required
          className="mt-1.5 field leading-relaxed font-normal"
        />
        <p className="mt-2 text-sm text-soft">
          Lines that start with ### are headings, and lines that start with a dash are list items.
          The advisor quotes precautions exactly as written here.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Button type="submit" disabled={pending}>
            {pending ? "Saving and indexing…" : "Save the text"}
          </Button>
          <Link href={href} className="text-sm underline underline-offset-4">
            View the page
          </Link>
          <p role="status" className={`text-sm ${state.error ? "text-danger" : "text-success"}`}>
            {pending ? "" : (state.error ?? state.ok)}
          </p>
        </div>
      </div>
      <section aria-labelledby="preview">
        <h2 id="preview" className="font-sans text-sm font-bold">
          What customers read
        </h2>
        <article
          lang={lang}
          dir={lang === "ar" ? "rtl" : "ltr"}
          className="mt-1.5 max-h-[calc(100svh-14rem)] overflow-y-auto border border-line bg-ivory px-6 pb-6 text-sm"
        >
          <GuideText body={text} />
        </article>
      </section>
    </form>
  );
}
