import { describe, expect, it, vi } from "vitest";
import { product } from "../helpers";

vi.mock("next/headers", () => ({ headers: () => Promise.resolve(new Headers()) }));
const { allow, clientAddress } = await import("@/server/rate-limit");
const { summarise } = await import("@/server/advisor/cards");

describe("rate limit", () => {
  it("reads the address that the trusted proxy added", () => {
    expect(clientAddress("made-up, 10.0.0.7", 1)).toBe("10.0.0.7");
    expect(clientAddress("made-up, 10.0.0.7, 10.0.0.1", 2)).toBe("10.0.0.7");
    expect(clientAddress("10.0.0.7", 3)).toBe("10.0.0.7");
    expect(clientAddress(null, 1)).toBe("local");
  });
  it("opens again when the window has passed", () => {
    expect([1, 2, 3].map((t) => allow("a", 2, 100, t))).toEqual([true, true, false]);
    expect(allow("a", 2, 100, 102)).toBe(true);
  });
});

describe("product card", () => {
  const variants = [
    { format: "bottle-30" as const, label: "30 ml bottle", price: 90, stock: 0 },
    { format: "bottle-50" as const, label: "50 ml bottle", price: 135, stock: 4 },
  ];
  const build = (list: typeof variants) =>
    summarise({ ...product("argan"), active: true, variants: list } as never);
  it("offers the cheapest size that can be bought now", () => {
    expect(build(variants)).toMatchObject({ format: "bottle-50", price: 135, inStock: true });
  });
  it("shows a sold-out oil as sold out", () => {
    expect(build(variants.map((v) => ({ ...v, stock: 0 })))).toMatchObject({ inStock: false });
  });
});
