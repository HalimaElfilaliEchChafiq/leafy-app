import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/server/env";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;

const POOL_SIZE = 10;
const holder = globalThis as unknown as { leafyDb?: Database };

/** One pool per process, kept across hot reloads in development. */
export function db(): Database {
  holder.leafyDb ??= drizzle(postgres(env().DATABASE_URL, { max: POOL_SIZE, onnotice: () => {} }), {
    schema,
  });
  return holder.leafyDb;
}
