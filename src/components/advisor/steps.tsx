import { Check, ShieldCheck, TriangleAlert } from "lucide-react";
import type { Step, StepId } from "@/server/advisor/pipeline";

const TITLES: Record<StepId, string> = {
  found: "Search the guide",
  precaution: "Look for precautions",
  catalogue: "Check the catalogue",
  answer: "Answer",
};
const ORDER = Object.keys(TITLES) as StepId[];

const SITUATION_WORDS = (id: string) => id.replace(/-/g, " ");

function describe(step: Step): { text: string[]; alert: boolean } {
  switch (step.id) {
    case "found":
      return {
        text: step.headings.length ? step.headings.map((h) => `Found: ${h}`) : ["Nothing found"],
        alert: false,
      };
    case "precaution":
      if (step.situations.length === 0)
        return { text: ["No special situation mentioned"], alert: false };
      return {
        text: [`Situation: ${step.situations.map(SITUATION_WORDS).join(", ")}`, ...step.lines],
        alert: true,
      };
    case "catalogue": {
      const lines = [
        ...step.missing.map((m) => `Not in the catalogue: ${m}`),
        ...step.removed.map((r) => `Ruled out: ${r.id}`),
        ...(step.kept.length ? [`Allowed: ${step.kept.join(", ")}`] : []),
      ];
      return {
        text: lines.length ? lines : ["No product to check"],
        alert: step.missing.length + step.removed.length > 0,
      };
    }
    case "answer":
      return { text: ["Shown only after every check"], alert: false };
  }
}

/** The path of one answer, filled in as the server reports each step. */
export function CheckSteps({ steps, busy }: { steps: Step[]; busy: boolean }) {
  const reached = steps.length;
  return (
    <ol className="border-s-4 border-warning-line bg-warning-ground px-5 py-5">
      {ORDER.map((id, index) => {
        const step = steps.find((s) => s.id === id);
        const result = step && describe(step);
        const Icon = result?.alert ? TriangleAlert : id === "answer" ? ShieldCheck : Check;
        return (
          <li
            key={id}
            className="grid grid-cols-[1.75rem_1fr] gap-3 pb-5 last:pb-0"
            aria-current={busy && index === reached ? "step" : undefined}
          >
            <span
              className={`grid size-7 place-items-center rounded-full text-sm font-bold ${step ? (result!.alert ? "bg-warning text-white" : "bg-forest text-ivory") : "border border-line text-soft"} ${busy && index === reached ? "animate-pulse border-warning" : ""}`}
            >
              {step ? <Icon aria-hidden strokeWidth={1.75} className="size-4" /> : index + 1}
            </span>
            <div className={step ? "" : "text-soft"}>
              <p className="text-sm font-bold">{TITLES[id]}</p>
              {result?.text.map((line) => (
                <p
                  key={line}
                  dir="auto"
                  className="animate-[rise_240ms_var(--ease-out)] text-sm break-words"
                >
                  {line}
                </p>
              ))}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
