import type { AdvisorEvent } from "@/server/advisor/events";

/** Reads newline-delimited JSON as it arrives. */
export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<AdvisorEvent> {
  const reader = body
    .pipeThrough(new TextDecoderStream() as ReadableWritablePair<string, Uint8Array>)
    .getReader();
  let rest = "";
  for (;;) {
    const { done, value } = await reader.read();
    const lines = (rest + (value ?? "")).split("\n");
    rest = done ? "" : lines.pop()!;
    for (const line of lines) if (line.trim()) yield JSON.parse(line) as AdvisorEvent;
    if (done) return;
  }
}
