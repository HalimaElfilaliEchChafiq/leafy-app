# LEAFY

An online store for cold-pressed oils from Fès, Morocco, with an oil advisor that checks every answer against the brand's own guide before the customer sees it.

[![CI](https://github.com/HalimaElfilaliEchChafiq/leafy-app/actions/workflows/ci.yml/badge.svg)](https://github.com/HalimaElfilaliEchChafiq/leafy-app/actions/workflows/ci.yml)
![Coverage of the core and server code: 88%](https://img.shields.io/badge/coverage-88%25-1d6a43)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-012e2f)](LICENSE)
[![Docker Compose](https://img.shields.io/badge/docker-compose-064e40)](docker-compose.yml)

[![The home page of the store. Open the project page with the video.](docs/screenshots/home.png)](https://halima-elfilali-portfolio.netlify.app/projects/leafy)

[Watch the three-minute video on the project page.](https://halima-elfilali-portfolio.netlify.app/projects/leafy)

## Results

| What was measured                                                     | Result                                   | To compare with              | Command                                   |
| --------------------------------------------------------------------- | ---------------------------------------- | ---------------------------- | ----------------------------------------- |
| Correct behaviour on 90 safety questions the advisor had never seen   | **95.6%** (95% interval: 89 to 98%)      | target set in advance: 95%   | `pnpm evaluate safety --set=safety_final` |
| Unsafe answers in those 90 questions                                  | **0**                                    | target: 0                    | same                                      |
| Invented products in 128 recommendations, over all question sets      | **0**                                    | target: 0                    | the safety and language commands below    |
| Right page of the guide among the first five results, 60 questions    | **95%**                                  | keyword search alone: 75%    | `pnpm evaluate retrieval`                 |
| Correct answers in the right language, 30 questions                   | **100%** after tuning on these questions | target: 90%                  | `pnpm evaluate language`                  |
| Time per answer on a laptop graphics card, median and 95th percentile | **1.6 s and 2.4 s**                      | Qwen3.5-9B: 7.5 s and 13.1 s | `pnpm evaluate safety --set=safety_final` |
| Lighthouse on a phone: home, product, shop and advisor pages          | **100** in all four categories           | target: 95                   | `pnpm lighthouse`                         |

The 95.6% comes from the first run on those questions, before any fix. The four misses were three harmless questions answered too carefully and one misspelled oil name. Two earlier question sets did expose unsafe answers on their first run, 9 in 99 questions. They were fixed with rules and tests, and the final code gives none. Every first run is in [performance](docs/PERFORMANCE.md#safety-results-first-runs-included). The models are described in [models](docs/MODELS.md).

## What it does and why

LEAFY sells 29 oils, and customers do not know which one to choose. A general chatbot can invent a product, or miss that an oil is not for pregnant women. This store answers from the brand's guide only. A language model may write the text, but tested code decides which products and which warnings the customer sees.

- **Oil advisor** in English, French and Arabic, with a source for every answer and a panel that shows each check.
- **Safety rules in code** for pregnancy, breastfeeding, children, allergies and other situations. The precaution of the guide is quoted word for word.
- **Guided quiz:** four questions and a safety check, then up to three oils with a reason and a source.
- **Blend builder** with a live bottle, label and price. A strong oil stops at its limit.
- **Store for phones first:** search that forgives typing mistakes, filters, formats, cash on delivery and a prepared WhatsApp message.
- **Admin area** for orders, prices, stock and the guide. The advisor uses an edited text in its next answer.
- **Product pictures from a 3D pipeline:** one bottle family in Blender, and a label drawn for every oil in the catalogue.
- **Works without a model:** the advisor then quotes the guide, with the same safety rules.

| Safety check                                                                                                   | Blend builder                                                                    |
| -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| ![The advisor refuses tea tree oil during pregnancy and quotes the guide](docs/screenshots/advisor-safety.png) | ![A blend of two oils in the preview bottle](docs/screenshots/blend-builder.png) |

This is a demonstration store. Orders are not processed, prices are sample prices, and product pictures are 3D renders.

## Architecture

![Architecture: the storefront, the advisor, the search, the language model, and the safety and catalogue check before the customer](docs/images/architecture.png)

The stack is Next.js, TypeScript, Tailwind CSS, PostgreSQL with pgvector, Drizzle and Ollama. Main decisions:

- [Safety is enforced in code](docs/adr/0002-safety-in-code.md)
- [Hybrid search](docs/adr/0003-retrieval.md) and [the language model](docs/adr/0004-language-model.md), both chosen by measurement
- [Blend limits](docs/adr/0006-blend-limits.md) and [prices](docs/adr/0005-pricing.md)

More: [architecture](docs/ARCHITECTURE.md), [security](docs/SECURITY.md).

## Quick start with Docker

You need no account, no key and no graphics card.

1. **Install the prerequisites:** [Git](https://git-scm.com/downloads) and [Docker Desktop](https://www.docker.com/products/docker-desktop/) for Windows or macOS, or [Docker Engine](https://docs.docker.com/engine/install/) with the Compose plugin (2.30 or later) for Linux. Start Docker. Plan for 4 GB of free memory and 4 GB of free disk space.

2. **Get the code:**

   ```sh
   git clone https://github.com/HalimaElfilaliEchChafiq/leafy-app.git
   cd leafy-app
   ```

3. **Create the configuration.** You do not need to change any value.

   Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

   macOS or Linux:

   ```sh
   cp .env.example .env
   ```

4. **Start the store.** The first start downloads about 1 GB and takes 3 to 10 minutes, depending on your connection. Later starts take a few seconds.

   ```sh
   docker compose up --build --wait
   ```

   The command ends with `Container leafy-web-1 Healthy`. The catalogue, the guide and 25 sample orders are now in the database, so there is no other data to download.

5. **Open <http://localhost:3400>** and take the tour:
   1. In **Oils**, type `jojjoba` with the typing mistake, then filter by "Dry hair".
   2. Open **Argan**, choose the 50 ml bottle and read the precautions.
   3. In **Blend builder**, add Peppermint and push its slider to the right. It stops.
   4. In **Ask the advisor**, ask: `I'm pregnant and I have dandruff. Can I use tea tree oil?`
   5. Open <http://localhost:3400/admin>, sign in with `leafy-demo`, and change a price or an order.

6. **Stop** the store, or **reset** it and delete its data:

   ```sh
   docker compose down
   docker compose down -v
   ```

## Optional: the language model on an NVIDIA graphics card

The default stack answers by quoting the guide. This profile adds the language model and the search by meaning. It needs 8 GB of graphics memory, a recent [NVIDIA driver](https://www.nvidia.com/en-us/drivers/) and, on Linux, the [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html). It downloads about 16 GB the first time.

```sh
docker compose --profile gpu up --build -d
docker compose logs -f models index
```

The advisor is ready when the log shows `reindex: 213 passages, embeddings on, gemma4:e4b ready`. Loading the model takes one to two minutes after the download. Press Ctrl+C to leave the log.

To use a hosted model instead, set these values in `.env` for any endpoint compatible with the OpenAI API, then start the default stack:

```ini
COMPOSE_LLM_PROVIDER=openai
COMPOSE_LLM_BASE_URL=https://your-provider.example/v1
LLM_MODEL=the-model-name
LLM_API_KEY=your-key
```

## Optional: local development

Install [Node.js 24](https://nodejs.org/en/download) and keep Docker for the database. The commands are the same in PowerShell, on macOS and on Linux. Stop the Docker store first with `docker compose down`, because it uses the same port.

```sh
npm install -g pnpm@11.29.1
pnpm install
docker compose up -d db --wait
pnpm db migrate seed demo
pnpm dev
```

Open <http://localhost:3400>. `pnpm storybook` shows the components on port 3412.

For the language model, install [Ollama](https://ollama.com/download), run `ollama pull gemma4:e4b` and `ollama pull embeddinggemma:300m`, set `LLM_PROVIDER=ollama` and `EMBEDDING_BASE_URL=http://localhost:11434` in `.env`, run `pnpm db reindex` and start again.

## Reproduce the results

These commands need the local development setup. The evaluations also need the language model.

| Command                                      | What it gives                    | Time on the reference laptop |
| -------------------------------------------- | -------------------------------- | ---------------------------- |
| `pnpm evaluate retrieval`                    | Search quality                   | under 1 minute               |
| `pnpm evaluate safety --split=all`           | 120 safety questions             | about 4 minutes              |
| `pnpm evaluate safety --set=safety_final`    | 90 further safety questions      | about 3 minutes              |
| `pnpm evaluate safety --set=safety_indirect` | 60 questions with indirect hints | about 2 minutes              |
| `pnpm evaluate language`                     | 30 questions, three languages    | about 1 minute               |
| `pnpm build && pnpm lighthouse`              | Page scores                      | about 4 minutes              |

Model answers vary slightly between runs, so expect small differences. Without a graphics card the store works as in the quick start, and the evaluations measure the answers that quote the guide.

To draw the product pictures again, install [Blender 5.3](https://www.blender.org/download/), add it to your path and run `pnpm render`. Prompts and seeds of the other pictures are in [`content/images`](content/images).

## If something goes wrong

| Problem                                | Solution                                                                                                                                    |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `Cannot connect to the Docker daemon`  | Start Docker Desktop and wait until it shows that the engine is running.                                                                    |
| Docker Desktop asks for WSL on Windows | Run `wsl --install` in PowerShell as administrator, then restart the computer.                                                              |
| `port is already allocated`            | Add `WEB_PORT=3500` or `DB_PORT=5500` to `.env`, start again and open the new port. With another database port, also change `DATABASE_URL`. |
| A download stops or times out          | Run the same command again. It continues with the parts that are missing.                                                                   |
| `leafy-web-1` is not healthy           | Run `docker compose logs setup web`. If the database password was changed after the first start, reset with `docker compose down -v`.       |
| The advisor only quotes the guide      | This is normal without a language model, and while the model is loading. See the two optional sections above.                               |
| `pnpm db` cannot reach the database    | Run `docker compose up -d db --wait`, and check that `.env` exists.                                                                         |

## Tests

```sh
pnpm test
pnpm exec playwright install chromium
pnpm build
pnpm test:e2e
```

There are 379 unit and integration tests, 47 browser tests on desktop and phone sizes with accessibility checks, and 22 component stories. CI also scans for secrets and known vulnerabilities, starts the Docker stack on a clean machine and checks the links of this page. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Project structure

```text
content/        catalogue, prices, policies, guide and FAQ in three languages
docs/           architecture, security, performance, models, decisions
drizzle/        database migrations
public/         fonts and web pictures
scripts/        database commands, evaluation, Lighthouse, picture pipeline
src/core/       prices, blends, search, quiz and safety rules
src/server/     database access, advisor, orders, sessions
src/app/        pages
src/components/ interface
tests/          unit, integration, end-to-end, stories, load, question sets
```

## Known limits

- The advisor gives cosmetic advice from the LEAFY guide. It does not give medical advice.
- Moroccan Arabic written in Latin letters is recognised for the most common safety words only.
- There is one admin account, and rate limits are kept in the memory of one process.
- The order confirmation goes through WhatsApp. There is no e-mail and no online payment.

## Credits

Created by Halima Elfilali Ech-Chafiq, founder of LEAFY.

Fonts under the SIL Open Font License: Bodoni Moda, Lato, Pinyon Script and IBM Plex Sans Arabic. Icons: [Lucide](https://lucide.dev) (ISC). Models: Gemma 4 and FLUX.2 [klein] (Apache-2.0), Z-Image-Turbo (Apache-2.0) and EmbeddingGemma (Gemma terms). Product pictures: [Blender](https://www.blender.org).

## Licence

The code is under the [MIT licence](LICENSE). The LEAFY name, logo and product pictures belong to the brand.
