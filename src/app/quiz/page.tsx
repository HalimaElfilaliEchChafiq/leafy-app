import type { Metadata } from "next";
import { Quiz } from "@/components/quiz";
import { PageHeading } from "@/components/ui";

export const metadata: Metadata = {
  title: "Find your oil",
  description:
    "Four questions and a safety check. Every suggestion comes with its source in our guide.",
  alternates: { canonical: "/quiz" },
};

export default function QuizPage() {
  return (
    <>
      <PageHeading title="Find your oil">
        <p>
          Four questions and a safety check. Every suggestion comes with its source in our guide.
        </p>
      </PageHeading>
      <Quiz />
    </>
  );
}
