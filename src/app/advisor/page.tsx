import type { Metadata } from "next";
import { headers } from "next/headers";
import { Chat } from "@/components/advisor/chat";
import { PageHeading } from "@/components/ui";
import type { Language } from "@/core/catalog";
import { EXAMPLES } from "@/server/advisor/phrases";

export const metadata: Metadata = {
  title: "Ask the advisor",
  description:
    "Ask about our oils in English, French or Arabic. Every answer comes from our own guide.",
  alternates: { canonical: "/advisor" },
};

/** The first language of the browser that the advisor speaks. */
async function browserLanguage(): Promise<Language> {
  const accepted = (await headers()).get("accept-language") ?? "";
  return (/\b(en|fr|ar)\b/i.exec(accepted)?.[1]?.toLowerCase() as Language | undefined) ?? "en";
}

export default async function AdvisorPage() {
  const lang = await browserLanguage();
  return (
    <>
      <PageHeading title="Ask the advisor">
        <p>
          It answers from our own guide, recommends only oils we sell, and says so when it does not
          know.
        </p>
      </PageHeading>
      <Chat examples={EXAMPLES[lang]} lang={lang} />
    </>
  );
}
