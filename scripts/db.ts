/** Database commands: create (first), migrate, seed, demo, demo-reset, reindex. Several can be given in one call. */
import { sql } from "drizzle-orm";
import postgres from "postgres";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { db } from "@/db/client";
import { advisorCache } from "@/db/schema";
import { configuredModel } from "@/server/advisor/model";
import { env } from "@/server/env";
import { reindexAll, resetDemoOrders, seedDemoOrders, seedStore } from "@/server/seed";

const COMMANDS: Record<string, () => Promise<string>> = {
  migrate: async () => {
    await migrate(db(), { migrationsFolder: "drizzle" });
    // Answers of an earlier release are not reused.
    await db().delete(advisorCache);
    return "schema is up to date";
  },
  seed: seedStore,
  demo: seedDemoOrders,
  "demo-reset": async () => `${await resetDemoOrders()} sample orders`,
  reindex: async () => {
    const { chunks, embedded } = await reindexAll();
    // Loaded here, so that the first customer does not wait for it.
    const model = configuredModel();
    const ready = await model?.warmUp().then(
      () => `, ${model.name} ready`,
      () => `, ${model.name} not reachable`,
    );
    return `${chunks} passages, embeddings ${embedded ? "on" : "off"}${ready ?? ""}`;
  },
};

/** Creates the database named in DATABASE_URL when it does not exist yet. */
async function createDatabase() {
  const url = new URL(env().DATABASE_URL);
  const name = decodeURIComponent(url.pathname.slice(1));
  url.pathname = "/postgres";
  const admin = postgres(url.toString(), { max: 1 });
  try {
    const found = await admin`SELECT 1 FROM pg_database WHERE datname = ${name}`;
    if (found.length === 0) await admin`CREATE DATABASE ${admin(name)}`;
  } finally {
    await admin.end();
  }
}

async function main() {
  const names = process.argv.slice(2);
  if (names[0] === "create") {
    await createDatabase();
    names.shift();
  }
  if (names.length === 0 || names.some((n) => !COMMANDS[n])) {
    throw new Error(`Usage: db <${Object.keys(COMMANDS).join("|")}> ...`);
  }
  await db().execute(sql`SELECT 1`);
  for (const name of names) console.info(`${name}: ${await COMMANDS[name]!()}`);
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  },
);
