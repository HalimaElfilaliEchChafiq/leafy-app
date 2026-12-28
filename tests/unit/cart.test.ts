import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkBlend } from "@/core/blend";
import {
  addLine,
  CartSchema,
  lineKey,
  MAX_LINES,
  MAX_QUANTITY,
  setLineQuantity,
  type CartLine,
} from "@/core/cart";
import { loadRecipes, recipeHref } from "@/server/blends";
import { customerErrors, CustomerSchema } from "@/server/checkout";
import { loadCatalogFile } from "@/server/content";
import { allow } from "@/server/rate-limit";

const argan = (quantity = 1): CartLine => ({
  kind: "product",
  productId: "argan",
  format: "classic-30",
  quantity,
});

describe("cart", () => {
  it("merges the same product and keeps formats apart", () => {
    const cart = addLine(addLine([], argan()), argan(2));
    expect(cart).toEqual([argan(3)]);
    expect(addLine(cart, { ...argan(), format: "classic-50" } as CartLine)).toHaveLength(2);
  });

  it("treats two blends with other volumes as two items", () => {
    const blend = (ml: number): CartLine => ({
      kind: "blend",
      name: "Mine",
      format: "classic-50",
      parts: [{ productId: "argan", ml }],
      quantity: 1,
    });
    expect(addLine([blend(10)], blend(20))).toHaveLength(2);
  });

  it("removes a line at zero and leaves the others alone", () => {
    const other = { ...argan(), productId: "rose" } as CartLine;
    expect(setLineQuantity([argan(), other], lineKey(argan()), 0)).toEqual([other]);
    expect(setLineQuantity([argan(), other], lineKey(argan()), 4)).toEqual([argan(4), other]);
  });

  it("is always valid, whatever is added", () => {
    const line = fc.record({
      kind: fc.constant("product" as const),
      productId: fc.constantFrom("argan", "rose", "jojoba"),
      format: fc.constantFrom("classic-30" as const, "classic-50" as const),
      quantity: fc.integer({ min: 1, max: MAX_QUANTITY }),
    });
    fc.assert(
      fc.property(fc.array(line, { maxLength: 60 }), (lines) => {
        const cart = lines.reduce<CartLine[]>(addLine, []);
        expect(CartSchema.safeParse(cart).success).toBe(true);
        expect(new Set(cart.map(lineKey)).size).toBe(cart.length);
        expect(cart.length).toBeLessThanOrEqual(MAX_LINES);
      }),
    );
  });
});

describe("blend ideas", () => {
  it("all respect the blend rules", () => {
    const catalog = loadCatalogFile();
    for (const recipe of loadRecipes())
      expect({
        name: recipe.name,
        issues: checkBlend(catalog, recipe.parts, recipe.format),
      }).toEqual({ name: recipe.name, issues: [] });
  });

  it("link to the builder with their volumes", () => {
    expect(decodeURIComponent(recipeHref(loadRecipes()[0]!))).toContain(
      "oils=sweet-almond:20,jojoba:30",
    );
  });
});

describe("checkout details", () => {
  const customer = CustomerSchema.parse({
    name: " Salma ",
    city: "Meknès",
    note: "",
    phone: "",
    address: "",
  });

  it("asks for no phone and no address in demo mode", () => {
    expect(customer.name).toBe("Salma");
    expect(customerErrors(customer, false)).toEqual({});
  });

  it("requires them for a real delivery", () => {
    expect(Object.keys(customerErrors(customer, true))).toEqual(["phone", "address"]);
    expect(
      customerErrors({ ...customer, phone: "0000 000 000", address: "Main street 1" }, true),
    ).toEqual({});
  });
});

describe("rate limit", () => {
  it("refuses past the limit and recovers after the window", () => {
    const at = (now: number) => allow("test", 2, 1000, now);
    expect([at(0), at(10), at(20), at(1015)]).toEqual([true, true, false, true]);
  });
});
