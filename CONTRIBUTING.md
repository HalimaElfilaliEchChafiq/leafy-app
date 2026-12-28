# Contributing

## Set up

Follow "Local development" in the [README](README.md), then turn on the Git hooks once:

```sh
git config core.hooksPath .githooks
```

## Before you commit

```sh
pnpm guard && pnpm format && pnpm lint && pnpm typecheck && pnpm test
pnpm build && pnpm test:e2e
```

- One logical change per commit, with a [Conventional Commits](https://www.conventionalcommits.org) subject and a body that says why.
- Interface, code and documents are in English. French and Arabic belong in the guide, the FAQ and the advisor.
- Colours, sizes and fonts come from the tokens in `src/app/globals.css`.
- No real phone number, address or customer in code, tests or pictures.

## Safety rules

A change in `src/core/safety.ts` needs a test in `tests/unit/safety.test.ts` and a run of `pnpm evaluate safety --split=dev`. Do not tune rules on the held-out questions: they are there to measure what the rules miss.

A precaution of the guide is never shortened or softened. `content/kb/precautions.lock.json` lists them, and a test fails when one disappears.
