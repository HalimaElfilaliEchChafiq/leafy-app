import type { ProductSummary } from "./cards";
import type { Answer, Step } from "./pipeline";

/** The lines sent to the browser while a question is being answered. */
export type AdvisorEvent =
  | { type: "step"; step: Step }
  | { type: "answer"; answer: Answer; products: ProductSummary[] }
  | { type: "error"; message: string };
