import { createHmac, timingSafeEqual, createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "./env";

const COOKIE = "leafy-admin";
const SESSION_HOURS = 8;
/** Shown in the README. Used only while the store is a demonstration without its own password. */
const DEMO_PASSWORD = "leafy-demo";

/** Sessions signed with a random secret end when the server restarts. */
const processSecret = randomBytes(32).toString("hex");

function secret(): string {
  const { SESSION_SECRET, STORE_MODE } = env();
  if (SESSION_SECRET) return SESSION_SECRET;
  if (STORE_MODE === "live") throw new Error("SESSION_SECRET is required in live mode");
  return processSecret;
}

function expectedPassword(): string {
  const { ADMIN_PASSWORD, STORE_MODE } = env();
  if (ADMIN_PASSWORD) return ADMIN_PASSWORD;
  if (STORE_MODE === "live") throw new Error("ADMIN_PASSWORD is required in live mode");
  return DEMO_PASSWORD;
}

const digest = (value: string) => createHash("sha256").update(value).digest();
export const passwordMatches = (given: string) =>
  timingSafeEqual(digest(given), digest(expectedPassword()));

const sign = (expires: string) => createHmac("sha256", secret()).update(expires).digest("hex");

export function createToken(now = Date.now()): string {
  const expires = String(now + SESSION_HOURS * 3_600_000);
  return `${expires}.${sign(expires)}`;
}

export function tokenIsValid(token: string | undefined, now = Date.now()): boolean {
  const [expires, signature] = token?.split(".") ?? [];
  if (!expires || !signature || !(Number(expires) > now)) return false;
  return timingSafeEqual(digest(signature), digest(sign(expires)));
}

export async function startSession() {
  (await cookies()).set(COOKIE, createToken(), {
    httpOnly: true,
    sameSite: "strict",
    secure: env().SITE_URL.startsWith("https://"),
    path: "/admin",
    maxAge: SESSION_HOURS * 3600,
  });
}

export async function endSession() {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
}

/** Called by every admin page and every admin action. */
export async function requireAdmin() {
  if (!tokenIsValid((await cookies()).get(COOKIE)?.value)) redirect("/admin/login");
}
