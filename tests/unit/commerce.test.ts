import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkBlend, isBlendFormat, maxMl, priceBlend } from "@/core/blend";
import { canMove, nextStatuses, ORDER_STATUSES, whatsappLink, whatsappMessage } from "@/core/order";
import { blendPrice, deliveryFee, formatMad, productPrice, roundUpTo } from "@/core/pricing";
import { catalog, policies, product } from "../helpers";

const codes = (...args: Parameters<typeof checkBlend>) => checkBlend(...args).map((i) => i.code);

describe("pricing", () => {
  it("adds packaging and rounds up to the next 5 MAD", () => {
    expect(productPrice(catalog, product("argan"), "classic-30")).toBe(90);
    expect(productPrice(catalog, product("argan"), "classic-50")).toBe(145);
  });
  it("refuses a format that is not sold", () => {
    expect(() => productPrice(catalog, product("tea-tree"), "classic-50")).toThrow(RangeError);
  });
  it("never rounds down and never adds a full step", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 1_000_000 }), (cents) => {
        const value = cents / 100;
        const rounded = roundUpTo(value, 5);
        return rounded % 5 === 0 && rounded >= value - 1e-6 && rounded - value < 5;
      }),
    );
  });
  it("ignores floating point noise", () => expect(roundUpTo(0.1 + 0.2 + 94.7, 5)).toBe(95));
  it("formats dirhams", () => {
    expect(formatMad(129)).toBe("129 MAD");
    expect(formatMad(1290)).toBe("1,290 MAD");
    expect(formatMad(12.5)).toBe("12.50 MAD");
  });
  it("costs more when a blend holds more of any oil", () => {
    fc.assert(
      fc.property(
        fc.float({ min: 1, max: 50, noNaN: true }),
        fc.float({ min: 1, max: 20, noNaN: true }),
        (ml, extra) =>
          blendPrice(catalog, [{ perMl: 2, ml: ml + extra }], "classic-50") >=
          blendPrice(catalog, [{ perMl: 2, ml }], "classic-50"),
      ),
    );
  });
});

describe("delivery", () => {
  it.each(["Fès", "fes", "FEZ", "Meknès", "meknes ", "فاس", "مكناس"])("is free in %s", (city) => {
    expect(deliveryFee(policies, city, 40)).toBe(0);
  });
  it("costs a flat fee elsewhere until the free threshold", () => {
    expect(deliveryFee(policies, "Rabat", 299)).toBe(35);
    expect(deliveryFee(policies, "Rabat", 300)).toBe(0);
  });
});

describe("blend rules", () => {
  const base = [
    { productId: "sweet-almond", ml: 20 },
    { productId: "jojoba", ml: 30 },
  ];
  it("accepts the example of the guide", () =>
    expect(checkBlend(catalog, base, "classic-50")).toEqual([]));
  it("prices it from the oils, the bottle and the fee", () => {
    expect(priceBlend(catalog, base, "classic-50")).toBe(
      roundUpTo(20 * 1.4 + 30 * 2.4 + 15 + 15, 5),
    );
  });
  it("stops an essential oil above its limit and says why", () => {
    const issues = checkBlend(
      catalog,
      [
        { productId: "sweet-almond", ml: 48 },
        { productId: "tea-tree", ml: 2 },
      ],
      "classic-50",
    );
    expect(issues.map((i) => i.code)).toContain("too-strong");
    expect(issues[0]!.message).toBe(
      "Tea Tree essential oil is limited to 1% of a blend: 0.5 ml in 50 ml.",
    );
  });
  it("limits essential oils together", () => {
    const parts = [
      { productId: "jojoba", ml: 48.75 },
      { productId: "tea-tree", ml: 0.5 },
      { productId: "peppermint", ml: 0.5 },
      { productId: "clove", ml: 0.25 },
    ];
    expect(codes(catalog, parts, "classic-50")).toEqual(["essential-total"]);
  });
  it("asks for a gentle base oil", () => {
    expect(
      codes(
        catalog,
        [
          { productId: "neem", ml: 3 },
          { productId: "castor", ml: 15 },
        ],
        "classic-30",
      ),
    ).toContain("no-carrier");
  });
  it("reports each other mistake", () => {
    expect(codes(catalog, [], "classic-30")).toEqual(["too-few-oils", "wrong-total"]);
    expect(
      codes(
        catalog,
        [
          { productId: "lavender", ml: 30 },
          { productId: "argan", ml: 30 },
        ],
        "classic-30",
      ),
    ).toEqual(["unknown-oil"]);
    expect(
      codes(
        catalog,
        [
          { productId: "argan", ml: 15 },
          { productId: "argan", ml: 15 },
        ],
        "classic-30",
      ),
    ).toEqual(["duplicate-oil"]);
    expect(
      codes(
        catalog,
        [
          { productId: "argan", ml: 30 },
          { productId: "jojoba", ml: 0 },
        ],
        "classic-30",
      ),
    ).toEqual(["invalid-volume"]);
    expect(
      codes(
        catalog,
        [
          { productId: "argan", ml: Number.NaN },
          { productId: "jojoba", ml: 30 },
        ],
        "classic-30",
      ),
    ).toEqual(["invalid-volume"]);
    const five = ["argan", "jojoba", "sesame", "sunflower", "grapeseed"].map((productId) => ({
      productId,
      ml: 6,
    }));
    expect(codes(catalog, five, "classic-30")).toEqual(["too-many-oils"]);
  });
  it("explains how to fill or empty the bottle", () => {
    const message = (ml: number) =>
      checkBlend(
        catalog,
        [
          { productId: "argan", ml },
          { productId: "jojoba", ml: 10 },
        ],
        "classic-30",
      )[0]!.message;
    expect(message(15)).toBe("Add 5 ml to fill the 30 ml bottle.");
    expect(message(25.5)).toBe("Remove 5.5 ml: the bottle holds 30 ml.");
  });
  it("never accepts a blend above any limit", () => {
    const part = fc.record({
      productId: fc.constantFrom(...catalog.products.map((p) => p.id)),
      ml: fc.integer({ min: 1, max: 5000 }).map((n) => n / 100),
    });
    fc.assert(
      fc.property(
        fc.array(part, { maxLength: 5 }),
        fc.constantFrom("classic-30" as const, "classic-50" as const),
        (parts, format) => {
          if (checkBlend(catalog, parts, format).length > 0) return true;
          const total = catalog.formats[format].volume_ml;
          return (
            parts.every((p) => p.ml <= maxMl(product(p.productId), total)) &&
            Math.abs(parts.reduce((s, p) => s + p.ml, 0) - total) < 0.005
          );
        },
      ),
      { numRuns: 500 },
    );
  });
  it("knows which formats hold a blend", () => {
    expect(isBlendFormat("classic-50")).toBe(true);
    expect(isBlendFormat("jar-30")).toBe(false);
  });
  it("cannot price an unknown oil", () =>
    expect(() => priceBlend(catalog, [{ productId: "x", ml: 1 }], "classic-30")).toThrow(
      RangeError,
    ));
});

describe("orders", () => {
  it("moves one step at a time and ends", () => {
    expect(canMove("new", "confirmed")).toBe(true);
    expect(canMove("new", "delivered")).toBe(false);
    expect(canMove("shipped", "cancelled")).toBe(false);
    expect(nextStatuses("delivered")).toEqual([]);
    for (const status of ORDER_STATUSES) expect(nextStatuses(status)).not.toContain(status);
  });
  const order = {
    number: "L-1026",
    customerName: "Salma",
    city: "Meknès",
    lines: [
      { title: "Argan oil", format: "50 ml bottle", quantity: 2, unitPrice: 145, details: "gift" },
    ],
    subtotal: 290,
    deliveryFee: 0,
    total: 290,
  };
  it("writes the WhatsApp message", () => {
    expect(whatsappMessage(order)).toBe(
      "Hello LEAFY, I would like to confirm order L-1026.\n\n2 x Argan oil, 50 ml bottle (gift): 290 MAD\n\nSubtotal: 290 MAD\nDelivery to Meknès: free\nTotal, cash on delivery: 290 MAD\n\nName: Salma",
    );
    expect(whatsappMessage({ ...order, deliveryFee: 35, total: 325 })).toContain(
      "Delivery to Meknès: 35 MAD",
    );
  });
  it("encodes the link and keeps only digits of the number", () => {
    const url = new URL(whatsappLink("+00 11-22", "a & b\nc"));
    expect(url.pathname).toBe("/001122");
    expect(url.searchParams.get("text")).toBe("a & b\nc");
    expect(whatsappLink(undefined, "x")).toBe("https://wa.me/?text=x");
  });
});
