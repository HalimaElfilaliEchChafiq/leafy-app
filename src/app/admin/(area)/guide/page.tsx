import { asc } from "drizzle-orm";
import { GuideList } from "@/components/admin/guide-list";
import { db } from "@/db/client";
import { kbSections } from "@/db/schema";
import { requireAdmin } from "@/server/auth";

const DATE = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" });

export default async function AdminGuidePage() {
  await requireAdmin();
  const sections = await db()
    .select({
      id: kbSections.id,
      lang: kbSections.lang,
      kind: kbSections.kind,
      title: kbSections.title,
      updatedAt: kbSections.updatedAt,
    })
    .from(kbSections)
    .orderBy(asc(kbSections.id));
  return (
    <>
      <h1 className="text-xl">Guide</h1>
      <p className="mt-2 max-w-prose text-sm text-soft">
        The advisor answers from these texts. Saving a text indexes it again, and the next answer
        uses it.
      </p>
      <GuideList sections={sections.map((s) => ({ ...s, updatedAt: DATE.format(s.updatedAt) }))} />
    </>
  );
}
