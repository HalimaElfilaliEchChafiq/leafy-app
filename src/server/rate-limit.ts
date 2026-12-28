import { headers } from "next/headers";

const buckets = new Map<string, number[]>();
const MAX_BUCKETS = 10_000;

/** Sliding window in memory. One instance serves the store, so no shared store is needed. */
export function allow(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const recent = (buckets.get(key) ?? []).filter((time) => now - time < windowMs);
  if (recent.length >= limit) {
    buckets.set(key, recent);
    return false;
  }
  if (buckets.size >= MAX_BUCKETS) buckets.clear();
  buckets.set(key, [...recent, now]);
  return true;
}

export async function clientKey(scope: string): Promise<string> {
  const forwarded = (await headers()).get("x-forwarded-for");
  return `${scope}:${forwarded?.split(",")[0]?.trim() ?? "local"}`;
}
