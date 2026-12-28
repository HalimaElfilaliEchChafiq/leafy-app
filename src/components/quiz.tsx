"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { CONCERNS, type Concern } from "@/core/catalog";
import type { QuizAnswers } from "@/core/quiz";
import type { Situation } from "@/core/situations";
import { quizAction, type QuizResult } from "@/server/quiz-action";
import { RecommendationCard } from "./recommendation";
import { Button, ButtonLink, CheckStrip } from "./ui";

const AREAS = [
  ["hair", "Hair and scalp"],
  ["skin", "Skin"],
  ["beard", "Beard"],
  ["nails", "Nails"],
  ["body", "Body"],
] as const;
const concerns = (area: string) =>
  (Object.keys(CONCERNS) as Concern[]).filter((c) => CONCERNS[c].area === area);
const label = (c: Concern) => (c === "dry-hair" ? "Dry hair or dry ends" : CONCERNS[c].label);

const CHECKS: { id: Situation; label: string }[] = [
  { id: "pregnancy", label: "Pregnant" },
  { id: "breastfeeding", label: "Breastfeeding" },
  { id: "children", label: "It is for a child" },
  { id: "nut-allergy", label: "Allergic to nuts" },
  { id: "sesame-allergy", label: "Allergic to sesame" },
  { id: "daisy-allergy", label: "Allergic to daisies or ragweed" },
  { id: "marine-allergy", label: "Allergic to seafood or seaweed" },
  { id: "other-allergy", label: "Another allergy" },
  { id: "sensitive-skin", label: "Sensitive skin" },
  { id: "medical", label: "A skin or scalp condition" },
];
const TITLES = [
  "What would you like to care for?",
  "Is there anything else?",
  "Which texture do you prefer?",
  "And the scent?",
  "Does any of this apply?",
];
const LAST = TITLES.length - 1;

type Draft = Partial<QuizAnswers> & { situations: Situation[] };

function Option({
  children,
  onClick,
  chosen,
}: {
  children: React.ReactNode;
  onClick: () => void;
  chosen?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={chosen}
      onClick={onClick}
      className="min-h-13 rounded-sm border border-line bg-paper px-5 py-3 text-left transition-colors hover:border-forest aria-pressed:border-forest aria-pressed:bg-forest aria-pressed:text-ivory"
    >
      {children}
    </button>
  );
}

function Results({
  results,
  answers,
  onRestart,
}: {
  results: QuizResult[];
  answers: Draft;
  onRestart: () => void;
}) {
  const cautious = answers.situations.length > 0;
  const professional = answers.situations.some((s) => s !== "sensitive-skin");
  return (
    <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
      <div>
        <h2 className="text-2xl" tabIndex={-1} data-focus>
          {results.length > 0
            ? `${results.length === 1 ? "One oil" : `${["", "", "Two", "Three"][results.length]} oils`} for you`
            : "Nothing we can suggest"}
        </h2>
        {results.length === 0 && (
          <p className="mt-4 max-w-prose text-soft">
            Our guide has no oil that fits all of your answers. Ask the advisor, or change one
            answer.
          </p>
        )}
        <div className="mt-8">
          {results.map((r) => (
            <RecommendationCard
              key={r.productId}
              product={r.product}
              reason={r.reason}
              matches={r.matches}
              source={{ href: `/guide/en/${r.source.slug}`, label: `${r.product.name}, our guide` }}
              notes={[
                ...r.precautions.map((p) => p.text),
                ...(r.status === "no-information"
                  ? ["Our guide has no information about this oil for your situation."]
                  : []),
              ]}
            />
          ))}
        </div>
      </div>
      <div className="space-y-6 lg:pt-20">
        {cautious && (
          <CheckStrip title="We checked your situation">
            <p>Oils that our guide advises against were removed.</p>
            {professional && (
              <p className="mt-2">
                Please ask a doctor, midwife or pharmacist before you use any oil.
              </p>
            )}
          </CheckStrip>
        )}
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/advisor">Ask the advisor</ButtonLink>
          <Button tone="line" onClick={onRestart}>
            Start again
          </Button>
        </div>
      </div>
    </div>
  );
}

export function Quiz() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Draft>({ situations: [] });
  const [results, setResults] = useState<QuizResult[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const root = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) first.current = false;
    else root.current?.querySelector<HTMLElement>("[data-focus]")?.focus();
  }, [step, results]);

  const next = (change: Partial<Draft>) => {
    setAnswers({ ...answers, ...change });
    setStep(step + 1);
  };
  const finish = () =>
    startTransition(async () => {
      try {
        setFailed(false);
        setResults(await quizAction(answers));
      } catch {
        setFailed(true);
      }
    });
  const toggle = (id: Situation) =>
    setAnswers({
      ...answers,
      situations: answers.situations.includes(id)
        ? answers.situations.filter((s) => s !== id)
        : [...answers.situations, id],
    });

  if (results)
    return (
      <div ref={root} className="shell pb-24">
        <Results
          results={results}
          answers={answers}
          onRestart={() => {
            setResults(null);
            setAnswers({ situations: [] });
            setStep(0);
          }}
        />
      </div>
    );

  const area = answers.goal ? CONCERNS[answers.goal].area : "hair";
  return (
    <div ref={root} className="shell pb-24">
      <div className="max-w-4xl">
        <div className="flex items-center gap-4">
          <p className="text-sm text-soft tabular-nums">
            {step < LAST ? `Question ${step + 1} of ${LAST}` : "One safety check"}
          </p>
          <div aria-hidden className="h-px flex-1 bg-line">
            <div
              className="h-px origin-left bg-forest transition-transform duration-[240ms]"
              style={{ transform: `scaleX(${(step + 1) / TITLES.length})` }}
            />
          </div>
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="flex min-h-11 items-center gap-1.5 text-sm font-bold"
            >
              <ArrowLeft aria-hidden strokeWidth={1.5} className="size-4" />
              Back
            </button>
          )}
        </div>
        <h2 tabIndex={-1} data-focus className="mt-8 text-2xl outline-none">
          {TITLES[step]}
        </h2>
        <div key={step} className="mt-8 animate-[rise_240ms_var(--ease-out)]">
          {step === 0 && (
            <div className="space-y-7">
              {AREAS.map(([id, title]) => (
                <div key={id} className="grid gap-3 md:grid-cols-[9rem_1fr] md:gap-6">
                  <h3 className="font-sans text-sm font-bold md:pt-4">{title}</h3>
                  <div className="flex flex-wrap gap-2.5">
                    {concerns(id).map((c) => (
                      <Option
                        key={c}
                        chosen={answers.goal === c}
                        onClick={() => next({ goal: c, second: undefined })}
                      >
                        {label(c)}
                      </Option>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          {step === 1 && (
            <div className="flex flex-wrap gap-2.5">
              {(concerns(area).length > 1 ? concerns(area) : concerns("skin"))
                .filter((c) => c !== answers.goal)
                .map((c) => (
                  <Option key={c} chosen={answers.second === c} onClick={() => next({ second: c })}>
                    {label(c)}
                  </Option>
                ))}
              <Option onClick={() => next({ second: undefined })}>Nothing else</Option>
            </div>
          )}
          {step === 2 && (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {(
                [
                  ["light", "Light, absorbed quickly"],
                  ["medium", "Balanced"],
                  ["rich", "Rich and protective"],
                  ["any", "No preference"],
                ] as const
              ).map(([id, text]) => (
                <Option
                  key={id}
                  chosen={answers.texture === id}
                  onClick={() => next({ texture: id })}
                >
                  {text}
                </Option>
              ))}
            </div>
          )}
          {step === 3 && (
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Option chosen={answers.scent === "none"} onClick={() => next({ scent: "none" })}>
                No strong scent
              </Option>
              <Option chosen={answers.scent === "any"} onClick={() => next({ scent: "any" })}>
                Any scent is fine
              </Option>
            </div>
          )}
          {step === LAST && (
            <>
              <p className="mb-5 max-w-prose text-soft">
                We leave out the oils that our guide advises against. Nothing is stored.
              </p>
              <div className="flex flex-wrap gap-2.5">
                {CHECKS.map((c) => (
                  <Option
                    key={c.id}
                    chosen={answers.situations.includes(c.id)}
                    onClick={() => toggle(c.id)}
                  >
                    {c.label}
                  </Option>
                ))}
              </div>
              <Button className="mt-8" disabled={pending} onClick={finish}>
                {pending
                  ? "Checking the guide"
                  : answers.situations.length > 0
                    ? "See my oils"
                    : "None of these, see my oils"}
              </Button>
              <p role="alert" className="mt-4 text-sm text-danger">
                {failed && "The guide could not be read. Check your connection and try again."}
              </p>
            </>
          )}
        </div>
      </div>
      <p className="mt-14 text-sm text-soft">
        You would rather ask in your own words?{" "}
        <Link href="/advisor" className="font-bold text-ink underline underline-offset-4">
          Talk to the advisor
        </Link>
      </p>
    </div>
  );
}
