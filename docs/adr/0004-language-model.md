# 4. Gemma 4 E4B as the local language model

Status: accepted, December 2026

## Context

The advisor writes in English, French and Arabic, follows a JSON schema and shares an 8 GB graphics card with an embedding model. The rule set in advance: the best score on the language questions, provided that the safety questions are not worse and that 1.5 GB of the card stays free.

## Options

Both models ran on the same questions, with the same prompt, at 4-bit quantisation in Ollama.

|                                         | Gemma 4 E4B | Qwen3.5-9B |
| --------------------------------------- | ----------- | ---------- |
| Language questions correct (30)         | **83.3%**   | 70.0%      |
| Safety questions correct (81, tuning)   | 96.3%       | 96.3%      |
| Time per answer, median                 | **3.3 s**   | 7.5 s      |
| Time per answer, 95th percentile        | **4.7 s**   | 13.1 s     |
| Graphics memory in use, with embeddings | **5.6 GB**  | 7.5 GB     |

Qwen3.5-9B did not fit next to the embedding model: 12% of it ran on the processor. Safety is equal because the check in code, not the model, decides it.

These figures were taken while the prompt was still being written. The final figures of the chosen model are in [PERFORMANCE.md](../PERFORMANCE.md).

## Decision

Gemma 4 E4B, called twice for each question. The first call is short and reads what the customer says about themselves. The second drafts the answer. The two tasks in one call made the model overlook situations that people describe indirectly.

`LLM_PROVIDER=openai` switches to any compatible hosted endpoint, and `none` runs the store without a model.

## Consequences

The intervals of the language scores overlap (66 to 93% and 52 to 83%), so quality alone would not settle the choice. Speed and memory do.
