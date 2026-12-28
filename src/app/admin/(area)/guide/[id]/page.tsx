import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionForm } from "@/components/admin/section-form";
import { db } from "@/db/client";
import { kbSections } from "@/db/schema";
import { requireAdmin } from "@/server/auth";

export default async function EditSectionPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) notFound();
  const [section] = await db().select().from(kbSections).where(eq(kbSections.id, id));
  if (!section) notFound();
  return (
    <>
      <Link href="/admin/guide" className="text-sm underline underline-offset-4">
        All texts
      </Link>
      <h1 className="mt-3 text-xl" lang={section.lang} dir="auto">
        {section.title}
      </h1>
      <SectionForm
        id={section.id}
        lang={section.lang}
        body={section.body}
        href={`/guide/${section.lang}/${section.slug}`}
      />
    </>
  );
}
