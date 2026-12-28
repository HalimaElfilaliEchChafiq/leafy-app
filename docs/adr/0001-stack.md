# 1. Next.js, PostgreSQL and Drizzle in one application

Status: accepted, December 2026

## Context

The store needs fast public pages, a protected admin area, an advisor that streams its progress, and data that one person can maintain. It has to run on a laptop with one command and on a free host.

## Options

- A static site with a separate API. Two deployments, and prices would be copied into the build.
- Next.js with a hosted search and a vector database. More services to pay for and to keep in step.
- Next.js with PostgreSQL for everything: products, orders, guide, keyword search and vectors.

## Decision

One Next.js 16 application with Server Components and Server Actions, PostgreSQL 17 with `pgvector` and `pg_trgm`, and Drizzle for typed queries and SQL migrations. Pages read the database on each request, so a price changed in the admin area is visible at once.

TypeScript stays at 6.0 because `typescript-eslint` does not support 7 yet (checked on 28 December 2026).

## Consequences

There is one process and one database to run. A cache in front of the pages would be needed for heavy traffic. `docs/PERFORMANCE.md` has the measured capacity without one.
