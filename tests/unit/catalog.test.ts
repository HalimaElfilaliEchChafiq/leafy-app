import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CatalogSchema, displayName } from "@/core/catalog";
import { productPrice } from "@/core/pricing";
import { cards, catalog, LANGUAGES, policies, product, sections } from "../helpers";

describe("catalogue", () => {
  it("holds 29 oils, each with a complete card in three languages", () => {
    expect(catalog.products).toHaveLength(29);
    for (const { id } of catalog.products)
      for (const lang of LANGUAGES) {
        const card = cards[id]?.[lang];
        expect(card?.uses.length, `${id} ${lang} uses`).toBeGreaterThan(0);
        expect(card?.precautions.length, `${id} ${lang} precautions`).toBeGreaterThan(0);
        expect(card?.plant.length, `${id} ${lang} plant`).toBeGreaterThan(0);
      }
  });

  it("has no guide card without a product", () => {
    expect(Object.keys(cards).sort()).toEqual(catalog.products.map((p) => p.id).sort());
  });

  it("limits every essential oil to 1% of a blend or less", () => {
    for (const p of catalog.products.filter((p) => p.kind === "essential"))
      expect(p.max_blend_percent, p.id).toBeLessThanOrEqual(1);
  });

  it("rejects an essential oil sold in a large bottle", () => {
    const broken = { ...catalog, products: [{ ...product("clove"), formats: ["classic-50"] }] };
    expect(CatalogSchema.safeParse(broken).success).toBe(false);
  });

  it("rejects duplicate ids", () => {
    const broken = { ...catalog, products: [product("argan"), product("argan")] };
    expect(CatalogSchema.safeParse(broken).success).toBe(false);
  });

  it("names products for people", () => {
    expect(displayName(product("argan"))).toBe("Argan oil");
    expect(displayName(product("rosemary"))).toBe("Rosemary essential oil (Azir)");
    expect(displayName(product("shea-butter"))).toBe("Shea Butter");
  });
});

describe("knowledge base", () => {
  /* The precautions are the safety source of truth. Changing one is a deliberate act:
     it must come with a new checksum, so that a review cannot miss it. */
  it("keeps every precaution word for word", () => {
    const locked = JSON.parse(readFileSync("content/kb/precautions.lock.json", "utf8")) as Record<
      string,
      string
    >;
    for (const lang of LANGUAGES) {
      const lines = catalog.products.flatMap(({ id }) =>
        cards[id]![lang]!.precautions.map((p) => `${id}: ${p}`),
      );
      expect(createHash("sha256").update(lines.join("\n")).digest("hex"), lang).toBe(locked[lang]);
    }
  });

  it("states the same delivery fees as the policies", () => {
    const { flat_fee, free_from } = policies.delivery;
    const english = sections.find((s) => s.lang === "en" && s.slug === "section-3")!.body;
    const french = sections.find((s) => s.lang === "fr" && s.slug === "section-3")!.body;
    for (const text of [english, french]) {
      expect(text).toContain(`${flat_fee} MAD`);
      expect(text).toContain(`${free_from} MAD`);
      expect(text).toContain(String(policies.returns.days));
    }
  });
});

describe("prices", () => {
  it("makes the 50 ml bottle cheaper per millilitre than the 30 ml bottle", () => {
    for (const p of catalog.products.filter((p) => p.formats.includes("classic-50"))) {
      const small = productPrice(catalog, p, "classic-30") / 30;
      expect(productPrice(catalog, p, "classic-50") / 50, p.id).toBeLessThan(small);
    }
  });
});
