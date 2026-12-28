"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { ProductSummary } from "@/server/advisor/cards";
import type { Answer, Step } from "@/server/advisor/pipeline";
import { AnswerView } from "./answer";
import { CheckSteps } from "./steps";
import { readEvents } from "./stream";

type Turn = {
  id: number;
  question: string;
  steps: Step[];
  answer?: Answer;
  products: ProductSummary[];
  error?: string;
};
export type Example = { lang: "en" | "fr" | "ar"; text: string };

const HISTORY = 4;
const MAX_LENGTH = 400;
const FAILED = "The advisor could not be reached. Check your connection and try again.";

export function Chat({ examples }: { examples: Example[] }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const last = turns.at(-1);

  useEffect(() => {
    if (turns.length > 0) end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [turns.length, last?.answer, last?.error]);

  const update = (id: number, change: (turn: Turn) => Partial<Turn>) =>
    setTurns((all) => all.map((t) => (t.id === id ? { ...t, ...change(t) } : t)));

  const send = async (text: string) => {
    const question = text.trim();
    if (!question || busy) return;
    const id = turns.length;
    const history = turns.map((t) => t.question).slice(-HISTORY);
    const situations = [...new Set(turns.flatMap((t) => t.answer?.situations ?? []))];
    setBusy(true);
    setDraft("");
    setTurns((all) => [...all, { id, question, steps: [], products: [] }]);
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
            update(id, () => ({ answer: event.answer, products: event.products }));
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
                  <li key={example.text} className="border-b border-line">
                    <button
                      type="button"
                      lang={example.lang}
                      dir={example.lang === "ar" ? "rtl" : "ltr"}
                      onClick={() => void send(example.text)}
                      className="w-full py-4 text-start transition-colors hover:text-moss"
                    >
                      {example.text}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {turns.map((turn) => (
            <article key={turn.id} className="mb-10">
              <p
                dir="auto"
                className="ms-auto mb-6 w-fit max-w-[85%] rounded-md bg-forest px-5 py-3 text-ivory"
              >
                {turn.question}
              </p>
              <details className="mb-5 lg:hidden" open={!turn.answer}>
                <summary className="min-h-11 py-2.5 text-sm font-bold">
                  How this answer was checked
                </summary>
                <CheckSteps steps={turn.steps} busy={!turn.answer && !turn.error} />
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
          <div ref={end} className="scroll-mb-40" />
        </div>
        <form onSubmit={submit} className="sticky bottom-0 bg-ivory pt-3 pb-5">
          <div className="flex items-end gap-2.5">
            <label className="flex-1">
              <span className="sr-only">Your question, in English, French or Arabic</span>
              <textarea
                ref={input}
                rows={1}
                dir="auto"
                value={draft}
                maxLength={MAX_LENGTH}
                placeholder="Ask in English, French or Arabic"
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
              className="grid size-12 shrink-0 place-items-center rounded-sm bg-forest text-ivory transition-colors hover:bg-leaf disabled:bg-moss"
            >
              <ArrowUp aria-hidden strokeWidth={1.75} className="size-5" />
            </button>
          </div>
          <p className="mt-2 text-xs text-soft">
            Cosmetic advice only, from the LEAFY guide. Your messages are not stored in our
            database.
          </p>
        </form>
      </div>
      <section
        aria-label="How the answer is checked"
        className="hidden lg:sticky lg:top-28 lg:block lg:self-start"
      >
        <h2 className="text-lg">How this answer is checked</h2>
        <p className="mt-2 mb-5 text-sm text-soft">
          A language model may write the text. Our rules decide what you see.
        </p>
        <CheckSteps steps={last?.steps ?? []} busy={busy} />
      </section>
    </div>
  );
}
