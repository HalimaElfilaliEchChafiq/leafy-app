import type { Metadata } from "next";
import { Chat, type Example } from "@/components/advisor/chat";
import { PageHeading } from "@/components/ui";
import { exampleQuestions } from "@/server/advisor/phrases";

export const metadata: Metadata = {
  title: "Ask the advisor",
  description:
    "Ask about our oils in English, French or Arabic. Every answer comes from our own guide.",
  alternates: { canonical: "/advisor" },
};

export default function AdvisorPage() {
  const examples: Example[] = exampleQuestions;
  return (
    <>
      <PageHeading title="Ask the advisor">
        <p>
          It answers from our own guide, recommends only oils we sell, and says so when it does not
          know.
        </p>
      </PageHeading>
      <Chat examples={examples} />
    </>
  );
}
