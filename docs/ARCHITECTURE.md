# Architecture

![Architecture of the LEAFY store](images/architecture.png)

## Context

```mermaid
flowchart LR
  customer([Customer]) -->|browses, asks, orders| store[LEAFY store]
  owner([Shop owner]) -->|orders, prices, guide| store
  store -->|prepared order message| whatsapp[[WhatsApp]]
```

## Containers

```mermaid
flowchart LR
  browser[Browser] -->|pages, server actions| web[Next.js application]
  browser -->|question, NDJSON stream| web
  web -->|SQL| db[(PostgreSQL, pgvector)]
  web -.->|optional| ollama[Ollama: Gemma 4, EmbeddingGemma]
  web -.->|optional| cloud[OpenAI-compatible endpoint]
  blender[Blender pipeline] -->|web pictures, at build time| web
```

## Code

| Folder                      | Content                                                                       | Depends on       |
| --------------------------- | ----------------------------------------------------------------------------- | ---------------- |
| `src/core`                  | Prices, blends, search, quiz, orders, safety rules. Pure functions.           | nothing          |
| `src/server`                | Database access, knowledge search, advisor pipeline, sessions, server actions | `core`, `db`     |
| `src/db`                    | Schema and client                                                             |                  |
| `src/app`, `src/components` | Pages and interface                                                           | `core`, `server` |
| `content`                   | Catalogue, policies, guide and FAQ in three languages                         |                  |
| `scripts`                   | Database commands, evaluation, picture pipeline, repository guard             |                  |

`src/core` runs in the browser and on the server. The blend builder uses it to stop a slider, and the server uses the same function to accept or refuse the blend.

## How a question is answered

1. **Reading.** Word lists find the language, the situations (pregnancy, allergy, child and so on) and the oils that are named. A short model call reads the same message for what people say indirectly. The findings are added together, so the model can only make the answer more careful. A pregnancy or an allergy counts for the rest of the conversation. A question that is only about an oil LEAFY does not sell ends here.
2. **Search.** At the same time, keyword and vector search run in the customer's language and are merged by reciprocal rank fusion. The card of a named oil always comes first.
3. **Draft.** The model receives the passages and the product list, and returns JSON that follows a schema: subject, products and a reply. Product ids are limited to the catalogue by the schema.
4. **Check.** Products outside the catalogue or with a matching precaution are removed. With a situation, the text comes from fixed sentences and quoted precautions. Without one, the draft is used only if it has no medical claim, no unknown number and no unchecked product. A price or percentage that only the customer mentioned counts as unknown.
5. **Answer.** The browser received each step as it happened. The answer is sent only after the check.

Without a model, the word lists read the message alone, step 3 is skipped and the answer quotes the best passage. When the model service fails, it is left alone for 30 seconds, and answers quote the guide in the meantime.

## Data

| Table                      | Note                                                                                      |
| -------------------------- | ----------------------------------------------------------------------------------------- |
| `products`, `variants`     | Filled from `content/catalog.yaml` once, then edited in the admin area                    |
| `kb_sections`, `kb_chunks` | The guide and its passages, with folded text and vectors                                  |
| `orders`                   | Seeded rows are marked and are the only ones that a demo reset deletes                    |
| `advisor_cache`            | Checked answers without conversation history. Emptied when a price, stock or text changes |
| `advisor_events`           | Timings and decisions, never the text of a question                                       |

## Decisions

See the records in [`docs/adr`](adr).
