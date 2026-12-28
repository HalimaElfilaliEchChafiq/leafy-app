"use client";

import { ArrowRight, ArrowUp } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Language } from "@/core/catalog";
import { detectLanguage } from "@/core/language";
import type { ProductSummary } from "@/server/advisor/cards";
import type { Answer, Step } from "@/server/advisor/pipeline";
import { AnswerView } from "./answer";
import { CheckSteps, STEP_TITLES } from "./steps";
import { readEvents } from "./stream";

type Turn = {
  id: number;
  question: string;
  lang: Language;
  steps: Step[];
  answer?: Answer;
  products: ProductSummary[];
  error?: string;
};

const HISTORY = 4;
const MAX_LENGTH = 400;
const FAILED = "The advisor could not be reached. Check your connection and try again.";

export function Chat({ examples, lang: browser }: { examples: string[]; lang: Language }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const latest = useRef<HTMLElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const last = turns.at(-1);

  useEffect(() => {
    // The question stays in view, just under the header, and its answer follows it.
    if (turns.length > 0) latest.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [turns.length, last?.answer, last?.error]);

  const lang = last?.lang ?? browser;
  const say = STEP_TITLES[lang];
  const text = { lang, dir: lang === "ar" ? "rtl" : "ltr" } as const;

  const update = (id: number, change: (turn: Turn) => Partial<Turn>) =>
    setTurns((all) => all.map((t) => (t.id === id ? { ...t, ...change(t) } : t)));

  const send = async (text: string) => {
    const question = text.trim();
    if (!question || busy) return;
    const id = turns.length;
    // The steps start in the likely language. The answer then says which one it is.
    const lang = detectLanguage(question, last?.lang);
    const history = turns.map((t) => t.question).slice(-HISTORY);
    const situations = [...new Set(turns.flatMap((t) => t.answer?.situations ?? []))];
    setBusy(true);
    setDraft("");
    setTurns((all) => [...all, { id, question, lang, steps: [], products: [] }]);
    try {
      const response = await fetch("/api/advisor", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: question, history, situations }),
      });
      if (!response.ok || !response.body) {
        const { error } = (await response.json().catch(() => ({}))) as { error?: string };
        update(id, () => ({ error: error ?? FAILED }));
      } else {
        for await (const event of readEvents(response.body)) {
          if (event.type === "step") update(id, (t) => ({ steps: [...t.steps, event.step] }));
          else if (event.type === "answer")
            update(id, () => ({
              answer: event.answer,
              products: event.products,
              lang: event.answer.lang,
            }));
          else update(id, () => ({ error: event.message }));
        }
      }
    } catch {
      update(id, () => ({ error: FAILED }));
    }
    setBusy(false);
    input.current?.focus({ preventScroll: true });
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send(draft);
  };

  return (
    <div className="shell grid flex-1 gap-10 pb-10 lg:grid-cols-[1.7fr_1fr] lg:gap-16">
      <div className="flex min-h-[32rem] flex-col">
        <div className="flex-1" aria-live="polite" aria-busy={busy}>
          {turns.length === 0 && (
            <div>
              <h2 className="font-sans text-sm font-bold">Try one of these</h2>
              <ul className="mt-2 border-t border-line">
                {examples.map((example) => (
                  <li key={example} className="border-b border-line">
                    <button
                      type="button"
                      lang={browser}
                      dir={browser === "ar" ? "rtl" : "ltr"}
                      onClick={() => void send(example)}
                      className="group flex min-h-14 w-full items-center justify-between gap-4 py-3 text-start transition-colors hover:text-moss"
                    >
                      {example}
                      <ArrowRight
                        aria-hidden
                        strokeWidth={1.5}
                        className="size-4.5 shrink-0 text-gold-ink transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {turns.map((turn) => (
            <article
              key={turn.id}
              ref={turn === last ? latest : undefined}
              className="mb-10 scroll-mt-32 last:min-h-[calc(100svh-17rem)]"
            >
              <p
                dir="auto"
                className="ms-auto mb-6 w-fit max-w-[85%] rounded-md bg-forest px-5 py-3 text-ivory"
              >
                {turn.question}
              </p>
              <details className="mb-5 lg:hidden" open={!turn.answer}>
                <summary
                  lang={turn.lang}
                  dir="auto"
                  className="disclosure min-h-11 py-2.5 text-sm font-bold"
                >
                  {STEP_TITLES[turn.lang].checked}
                </summary>
                <CheckSteps
                  lang={turn.lang}
                  steps={turn.steps}
                  busy={!turn.answer && !turn.error}
                />
              </details>
              {turn.answer && <AnswerView answer={turn.answer} products={turn.products} />}
              {!turn.answer && !turn.error && (
                <div role="status" className="space-y-2.5">
                  <span className="sr-only">Reading the guide</span>
                  <div className="h-4 w-4/5 skeleton" />
                  <div className="h-4 w-3/5 skeleton" />
                </div>
              )}
              {turn.error && (
                <div
                  role="alert"
                  className="border-s-4 border-danger bg-danger-ground px-4 py-3 text-sm"
                >
                  <p>{turn.error}</p>
                  <button
                    type="button"
                    disabled={busy}
                    className="min-h-11 font-bold underline underline-offset-4"
                    onClick={() => void send(turn.question)}
                  >
                    Ask again
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
        <form onSubmit={submit} className="sticky bottom-0 border-t border-line bg-ivory pt-4 pb-5">
          <div dir={text.dir} className="flex items-end gap-2.5">
            <label className="flex-1">
              <span className="sr-only">Your question, in English, French or Arabic</span>
              <textarea
                ref={input}
                rows={1}
                dir={draft ? "auto" : text.dir}
                value={draft}
                maxLength={MAX_LENGTH}
                placeholder={say.placeholder}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
                }}
                className="block field-sizing-content max-h-40 field min-h-12 resize-none placeholder:text-soft"
              />
            </label>
            <button
              type="submit"
              disabled={busy || !draft.trim()}
              aria-label="Send"
              className="grid size-12 shrink-0 place-items-center rounded-sm bg-forest text-ivory transition-colors hover:bg-leaf disabled:border disabled:border-line disabled:bg-sand disabled:text-soft"
            >
              <ArrowUp aria-hidden strokeWidth={1.75} className="size-5" />
            </button>
          </div>
          <p {...text} className="mt-2 text-xs text-soft">
            {say.disclaimer}
          </p>
        </form>
      </div>
      <section
        aria-label="How the answer is checked"
        className="hidden lg:sticky lg:top-28 lg:block lg:self-start"
      >
        <h2 {...text} className="text-lg">
          {last ? say.checked : say.everyAnswer}
        </h2>
        <p {...text} className="mt-2 mb-5 text-sm text-soft">
          {say.rules}
        </p>
        <CheckSteps lang={lang} steps={last?.steps ?? []} busy={busy} />
      </section>
    </div>
  );
}
