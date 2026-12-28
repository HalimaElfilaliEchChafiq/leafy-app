import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Only the token and password functions are under test, not the framework.
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const load = async (variables: Record<string, string>) => {
  vi.resetModules();
  for (const [key, value] of Object.entries(variables)) vi.stubEnv(key, value);
  return import("@/server/auth");
};

describe("admin session", () => {
  beforeEach(() => {
    for (const key of ["ADMIN_PASSWORD", "SESSION_SECRET"]) vi.stubEnv(key, "");
    vi.stubEnv("STORE_MODE", "demo");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("accepts its own token until it expires", async () => {
    const { createToken, tokenIsValid } = await load({ SESSION_SECRET: "test-secret" });
    const token = createToken(0);
    expect(tokenIsValid(token, 1000)).toBe(true);
    expect(tokenIsValid(token, 9 * 3_600_000)).toBe(false);
  });

  it("refuses a changed, foreign or missing token", async () => {
    const first = await load({ SESSION_SECRET: "one" });
    const [expires, signature] = first.createToken().split(".") as [string, string];
    expect(first.tokenIsValid(`${Number(expires) + 1}.${signature}`)).toBe(false);
    expect(first.tokenIsValid(undefined)).toBe(false);
    expect(first.tokenIsValid("nonsense")).toBe(false);
    const second = await load({ SESSION_SECRET: "two" });
    expect(second.tokenIsValid(`${expires}.${signature}`)).toBe(false);
  });

  it("uses the configured password in place of the demonstration one", async () => {
    const { passwordMatches } = await load({ ADMIN_PASSWORD: "a long password" });
    expect(passwordMatches("a long password")).toBe(true);
    expect(passwordMatches("leafy-demo")).toBe(false);
  });

  it("does not run in live mode without a password and a secret", async () => {
    const auth = await load({ STORE_MODE: "live" });
    expect(() => auth.passwordMatches("leafy-demo")).toThrow("ADMIN_PASSWORD");
    expect(() => auth.createToken()).toThrow("SESSION_SECRET");
  });
});
