import { z } from "zod";
import { LANGUAGES } from "@/core/catalog";
import { SITUATIONS } from "@/core/situations";
import { ask } from "@/server/advisor";
import { summarise } from "@/server/advisor/cards";
import type { AdvisorEvent } from "@/server/advisor/events";
import { allow, clientKey } from "@/server/rate-limit";
import { listProducts } from "@/server/store";

const QuestionSchema = z.object({
  text: z.string().trim().min(1).max(400),
  history: z.array(z.string().max(400)).max(4).default([]),
  situations: z.array(z.enum(SITUATIONS)).max(SITUATIONS.length).default([]),
  lang: z.enum(LANGUAGES).optional(),
});
const QUESTIONS_PER_MINUTE = 20;
const MINUTE_MS = 60_000;

/** One JSON document per line: the steps of the check as they happen, then the answer. */
export async function POST(request: Request) {
  if (!allow(await clientKey("advisor"), QUESTIONS_PER_MINUTE, MINUTE_MS))
    return Response.json({ error: "Too many questions. Please wait a minute." }, { status: 429 });
  const question = QuestionSchema.safeParse(await request.json().catch(() => null));
  if (!question.success)
    return Response.json({ error: "Write a question of up to 400 characters." }, { status: 400 });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: AdvisorEvent) =>
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      try {
        const products = await listProducts();
        const names = (ids: string[]) =>
          ids.map((id) => products.find((p) => p.id === id)?.name.en ?? id);
        const answer = await ask(question.data, (step) =>
          send({
            type: "step",
            step:
              step.id === "catalogue"
                ? {
                    ...step,
                    kept: names(step.kept),
                    removed: step.removed.map((r) => ({ ...r, id: names([r.id])[0]! })),
                  }
                : step,
          }),
        );
        send({
          type: "answer",
          answer,
          products: answer.products.flatMap((p) =>
            products.filter((x) => x.id === p.id).map((x) => summarise(x, answer.lang)),
          ),
        });
      } catch (error) {
        console.error("Advisor failed:", (error as Error).message);
        send({ type: "error", message: "The advisor could not answer. Please try again." });
      }
      controller.close();
    },
  });
  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}
