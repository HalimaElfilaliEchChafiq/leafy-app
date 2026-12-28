"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { Language } from "@/core/catalog";
import { saveSectionAction, type FormState } from "@/server/admin-actions";
import { Button } from "../ui";

type Props = { id: number; lang: Language; body: string; href: string };

export function SectionForm({ id, lang, body, href }: Props) {
  // Keep what was typed when the server refuses it.
  const [state, action, pending] = useActionState(
    async (previous: FormState & { body: string }, form: FormData) => ({
      ...(await saveSectionAction(previous, form)),
      body: String(form.get("body")),
    }),
    { body },
  );
  return (
    <form action={action} className="mt-5 max-w-4xl">
      <input type="hidden" name="id" value={id} />
      <label className="text-sm font-bold">
        Text
        <textarea
          name="body"
          lang={lang}
          dir={lang === "ar" ? "rtl" : "ltr"}
          rows={24}
          key={state.body}
          defaultValue={state.body}
          required
          className="mt-1.5 field leading-relaxed font-normal"
        />
      </label>
      <p className="mt-2 text-sm text-soft">
        Lines that start with ### are headings, and lines that start with a dash are list items. The
        advisor quotes precautions exactly as written here.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving and indexing" : "Save the text"}
        </Button>
        <Link href={href} className="text-sm underline underline-offset-4">
          View the page
        </Link>
        <p role="status" className={`text-sm ${state.error ? "text-danger" : "text-success"}`}>
          {pending ? "" : (state.error ?? state.ok)}
        </p>
      </div>
    </form>
  );
}
