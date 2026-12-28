import { headers } from "next/headers";
import { env } from "./env";

const buckets = new Map<string, number[]>();
const MAX_BUCKETS = 10_000;

/** Sliding window in memory. One instance serves the store, so no shared store is needed. */
export function allow(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const recent = (buckets.get(key) ?? []).filter((time) => now - time < windowMs);
  const allowed = recent.length < limit;
  // Written again at the end, so that the first key is always the one used longest ago.
  buckets.delete(key);
  if (buckets.size >= MAX_BUCKETS) buckets.delete(buckets.keys().next().value!);
  buckets.set(key, allowed ? [...recent, now] : recent);
  return allowed;
}

/** Each trusted proxy adds one address at the end. What comes before can be made up. */
export function clientAddress(forwarded: string | null, trustedProxies: number): string {
  const addresses = (forwarded ?? "").split(",").map((a) => a.trim());
  return addresses.at(-trustedProxies) || addresses[0] || "local";
}

export async function clientKey(scope: string): Promise<string> {
  const forwarded = (await headers()).get("x-forwarded-for");
  return `${scope}:${clientAddress(forwarded, env().TRUSTED_PROXIES)}`;
}
