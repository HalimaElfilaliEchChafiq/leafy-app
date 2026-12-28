import { eq, min } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionForm } from "@/components/admin/section-form";
import { db } from "@/db/client";
import { kbSections } from "@/db/schema";
import { editedOn } from "@/lib/dates";
import { requireAdmin } from "@/server/auth";

const NAMES = { en: "English", fr: "French", ar: "Arabic" } as const;

export default async function EditSectionPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) notFound();
  const [section] = await db().select().from(kbSections).where(eq(kbSections.id, id));
  if (!section) notFound();
  const [first] = await db()
    .select({ at: min(kbSections.updatedAt) })
    .from(kbSections);
  const edited = editedOn(section.updatedAt, first!.at!);
  return (
    <>
      <Link href="/admin/guide" className="text-sm underline underline-offset-4">
        All texts
      </Link>
      <h1 className="mt-3 text-xl" lang={section.lang} dir="auto">
        {section.title}
      </h1>
      <p className="mt-1 text-sm text-soft">
        {NAMES[section.lang]}, {edited ? `edited on ${edited}` : "not edited since the import"}
      </p>
      <SectionForm
        id={section.id}
        lang={section.lang}
        body={section.body}
        href={`/guide/${section.lang}/${section.slug}`}
      />
    </>
  );
}
