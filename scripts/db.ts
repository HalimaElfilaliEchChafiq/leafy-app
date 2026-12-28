/** Database commands: migrate, seed, demo, reindex. Several can be given in one call. */
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { db } from "@/db/client";
import { reindexAll, seedDemoOrders, seedStore } from "@/server/seed";

const COMMANDS: Record<string, () => Promise<string>> = {
  migrate: async () => {
    await migrate(db(), { migrationsFolder: "drizzle" });
    return "schema is up to date";
  },
  seed: seedStore,
  demo: async () => `${await seedDemoOrders()} demo orders`,
  reindex: async () => {
    const { chunks, embedded } = await reindexAll();
    return `${chunks} passages, embeddings ${embedded ? "on" : "off"}`;
  },
};

async function main() {
  const names = process.argv.slice(2);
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
