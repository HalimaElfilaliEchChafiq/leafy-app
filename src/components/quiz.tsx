"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { CONCERNS, type Concern } from "@/core/catalog";
import type { QuizAnswers } from "@/core/quiz";
import type { Situation } from "@/core/situations";
import { quizAction, type QuizResult } from "@/server/quiz-action";
import { RecommendationCard } from "./recommendation";
import { Button, CheckStrip, TextLink } from "./ui";

const AREAS = [
  [["hair"], "Hair and scalp"],
  [["skin"], "Skin"],
  [["beard", "nails", "body"], "Beard, nails, body"],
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
  const birth = answers.situations.some((s) => s === "pregnancy" || s === "breastfeeding");
  const card = (r: QuizResult, lead: boolean) => (
    <RecommendationCard
      key={r.productId}
      lead={lead}
      product={r.product}
      reason={`Our guide says: “${r.reason}.”`}
      matches={r.matches}
      source={{ href: `/guide/en/${r.source.slug}`, label: `Source: ${r.product.name}, our guide` }}
      notes={[
        ...r.precautions.map((p) => p.text),
        ...(r.status === "no-information"
          ? ["Our guide has no information about this oil for your situation."]
          : []),
      ]}
    />
  );
  const [best, ...others] = results;
  return (
    <div>
      <h2 className="text-xl md:text-2xl" tabIndex={-1} data-focus>
        {results.length > 0
          ? `${results.length === 1 ? "One oil" : `${["", "", "Two", "Three"][results.length]} oils`} for you`
          : "Nothing we can suggest"}
      </h2>
      {results.length === 0 && (
        <p className="mt-4 max-w-prose text-soft">
          Our guide has no oil that fits all of your answers. Ask the advisor, or change one answer.
        </p>
      )}
      {cautious && (
        <CheckStrip title="We checked your situation" className="mt-6">
          <p>Oils that our guide advises against were removed.</p>
          {professional && (
            <p className="mt-2">
              {birth
                ? "Please ask a doctor, midwife or pharmacist before you use any oil."
                : "Please ask a doctor or pharmacist before you use any oil."}
            </p>
          )}
        </CheckStrip>
      )}
      {best && (
        <div className="mt-6 grid gap-x-16 gap-y-6 lg:grid-cols-[1.15fr_1fr]">
          <section aria-label="Best match">
            <p className="pb-2 text-sm font-bold text-gold-ink">Best match</p>
            {card(best, true)}
          </section>
          {others.length > 0 && (
            <section aria-label="Also a good match">
              <p className="pb-2 text-sm font-bold text-gold-ink">Also a good match</p>
              {others.map((r) => card(r, false))}
            </section>
          )}
        </div>
      )}
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-6 text-sm">
        <TextLink href="/advisor" className="py-2 font-bold">
          Ask the advisor about these oils
        </TextLink>
        <button
          type="button"
          onClick={onRestart}
          className="min-h-11 font-bold underline decoration-line underline-offset-4 hover:decoration-current"
        >
          Start again
        </button>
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
      <div>
        <div className="flex items-center gap-4">
          <p className="text-sm text-soft tabular-nums">
            {step < LAST ? `Question ${step + 1} of ${LAST}` : "One safety check"}
          </p>
          <div aria-hidden className="h-px flex-1 bg-line">
            <div
              className="h-px origin-left bg-forest transition-transform duration-[240ms]"
              style={{ transform: `scaleX(${Math.min(1, (step + 1) / LAST)})` }}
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
        <h2 tabIndex={-1} data-focus className="mt-8 text-xl outline-none md:text-2xl">
          {TITLES[step]}
        </h2>
        <div key={step} className="mt-8 animate-[rise_240ms_var(--ease-out)]">
          {step === 0 && (
            <div className="space-y-7">
              {AREAS.map(([areas, title]) => (
                <div key={title} className="grid gap-3 md:grid-cols-[9rem_1fr] md:gap-6">
                  <h3 className="font-sans text-sm font-bold md:pt-4">{title}</h3>
                  <div className="flex flex-wrap gap-2.5">
                    {areas.flatMap(concerns).map((c) => (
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
        Prefer to use your own words?{" "}
        <Link href="/advisor" className="font-bold text-ink underline underline-offset-4">
          Talk to the advisor
        </Link>
      </p>
    </div>
  );
}
