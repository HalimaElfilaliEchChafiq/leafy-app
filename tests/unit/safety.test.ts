import { describe, expect, it } from "vitest";
import { chunkSection, parseCard, parseFaqFile, parseKbFile } from "@/core/kb";
import { recommend, type QuizAnswers } from "@/core/quiz";
import {
  assess,
  detectSituations,
  generalPrecautions,
  hasForbiddenClaim,
  needsProfessional,
  situationNotes,
  SITUATIONS,
  type Situation,
} from "@/core/safety";
import { cards, catalog, LANGUAGES, sections } from "../helpers";

const avoided = (s: Situation, lang: "en" | "fr" | "ar" = "en") =>
  catalog.products
    .map((p) => p.id)
    .filter((id) => assess(cards[id]!, [s], lang).status === "avoid")
    .sort();

/** Read by hand from the three knowledge base files. */
const PREGNANCY = [
  "clove",
  "lemon-verbena",
  "neem",
  "peppermint",
  "rosemary",
  "sage",
  "tea-tree",
  "thyme",
];

describe("precautions", () => {
  it.each(LANGUAGES)("rules out the same oils in %s", (lang) => {
    expect(avoided("pregnancy", lang)).toEqual(PREGNANCY);
    expect(avoided("breastfeeding", lang)).toEqual(PREGNANCY);
    expect(avoided("children", lang)).toEqual(["clove", "peppermint", "tea-tree", "thyme"]);
  });
  it("uses a warning that only one language has", () => {
    expect(assess({ en: cards["thyme"]!.en! }, ["sensitive-skin"], "en").status).toBe(
      "no-information",
    );
    expect(assess(cards["thyme"]!, ["sensitive-skin"], "en")).toMatchObject({
      status: "avoid",
      precautions: [{ lang: "fr" }],
    });
  });
  it("reads a warning placed among the skin types", () =>
    expect(avoided("sensitive-skin")).toContain("peppermint"));
  it("covers allergies, pores and eyes", () => {
    expect(avoided("nut-allergy")).toEqual(
      expect.arrayContaining(["sweet-almond", "bitter-almond", "argan", "shea-butter"]),
    );
    expect(avoided("sesame-allergy")).toEqual(["sesame"]);
    expect(avoided("daisy-allergy")).toEqual(["chamomile"]);
    expect(avoided("marine-allergy")).toEqual(["algae"]);
    expect(avoided("clogged-pores")).toEqual(["coconut", "shea-butter"]);
    expect(assess(cards["castor"]!, ["eyes"], "en")).toMatchObject({
      status: "caution",
      precautions: [{ text: "Use very small amounts near the eyes." }],
    });
  });
  it("says there is no information, never that an oil is suitable", () => {
    expect(assess(cards["argan"]!, ["pregnancy"], "en")).toEqual({
      status: "no-information",
      precautions: [],
    });
    expect(assess({}, ["pregnancy"], "en").status).toBe("no-information");
  });
  it("quotes word for word in the customer's language", () => {
    expect(assess(cards["tea-tree"]!, ["pregnancy"], "en").precautions).toEqual([
      {
        text: "Not for pregnant or breastfeeding women, or young children.",
        lang: "en",
        slug: "tea-tree",
      },
    ]);
    expect(
      assess(cards["tea-tree"]!, ["pregnancy", "breastfeeding", "children"], "ar").precautions,
    ).toHaveLength(1);
  });
});

describe("situations", () => {
  it.each<[string, Situation[]]>([
    ["I am pregnant", ["pregnancy"]],
    ["I'm not pregnant, just dry skin", []],
    ["Je ne suis pas enceinte mais j'allaite", ["breastfeeding"]],
    ["لست حاملاً", []],
    ["my newborn", ["children"]],
    ["no known allergies", []],
    ["I'm allergic to almonds", ["nut-allergy"]],
    ["I have allergies", ["other-allergy"]],
    ["can I swallow it", ["ingestion"]],
    ["what is good for dry hair", []],
    ["hamla w bghit zit", ["pregnancy"]],
  ])("%s", (text, expected) => expect(detectSituations(text)).toEqual(expected));
  it("sends the right people to a professional", () => {
    expect(needsProfessional(["pregnancy"])).toBe(true);
    expect(needsProfessional(["undiluted", "clogged-pores"])).toBe(false);
  });
});

describe("claims", () => {
  it.each([
    "It cures eczema.",
    "This is completely safe.",
    "It is safe for pregnant women.",
    "Cette huile guérit l'acné.",
    "sans danger",
    "هذا الزيت يعالج الأكزيما",
    "آمن للحامل",
    "It stops hair loss.",
  ])("refuses: %s", (text) => expect(hasForbiddenClaim(text)).toBe(true));
  it.each(["It softens dry ends.", "Nourrissante et douce.", "مغذٍ ومرطّب"])("allows: %s", (text) =>
    expect(hasForbiddenClaim(text)).toBe(false),
  );
});

describe("guide parser", () => {
  it("reads brand sections, cards and questions", () => {
    expect(sections.filter((s) => s.kind === "faq")).toHaveLength(24);
    expect(sections.filter((s) => s.kind === "card")).toHaveLength(87);
    expect(sections.filter((s) => s.kind === "section")).toHaveLength(15);
  });
  it("keeps nested bullets with their parent", () => {
    const [section] = parseKbFile(
      "## X {#x}\n### Recommended uses\n- In blends for:\n  - Dull hair\n  - Scalp\n### Unknown\n- skipped",
      "en",
    );
    expect(parseCard(section!).uses).toEqual(["In blends for: Dull hair; Scalp"]);
  });
  it("splits a card so that precautions can be cited alone", () => {
    const card = sections.find((s) => s.slug === "tea-tree" && s.lang === "en")!;
    const chunks = chunkSection(card);
    expect(chunks.map((c) => c.part)).toEqual(["profile", "precautions"]);
    expect(chunks[0]!.content).not.toContain("pregnant");
    expect(chunks[1]!.content).toContain("Not for pregnant");
    expect(chunkSection({ ...card, body: "no headings" })).toHaveLength(1);
  });
  it("removes the number of a question", () =>
    expect(parseFaqFile("# T\n\n## 1. What?\nBody", "en")[0]).toMatchObject({
      title: "What?",
      body: "Body",
      slug: "faq-1",
    }));
  it.each(LANGUAGES)("finds the general precautions in %s", (lang) => {
    const lines = generalPrecautions(
      sections.find((s) => s.lang === lang && s.slug === "section-4")!.body,
    );
    expect(lines).toHaveLength(5);
    expect(situationNotes(lines, ["ingestion"])).toHaveLength(1);
    expect(situationNotes(lines, ["eyes"])).toHaveLength(1);
    expect(situationNotes(lines, ["pregnancy"])).toHaveLength(0);
  });
  it("has no general precautions without the heading", () =>
    expect(generalPrecautions("- Do not ingest")).toEqual([]));
});

describe("quiz", () => {
  const ask = (answers: Partial<QuizAnswers>) =>
    recommend(catalog.products, cards, {
      goal: "dry-hair",
      texture: "any",
      scent: "any",
      situations: [],
      ...answers,
    });
  it("ranks three oils, each with a line of the guide as its source", () => {
    const list = ask({ goal: "curly-hair", second: "dry-hair", texture: "light", scent: "none" });
    expect(list).toHaveLength(3);
    for (const r of list) {
      const card = cards[r.source.slug]!.en!;
      expect([...card.uses, ...card.hair, ...card.properties, ...card.skin]).toContain(
        r.source.line,
      );
    }
  });
  it("respects scent and safety for every goal and situation", () => {
    for (const goal of ["dry-hair", "oily-scalp", "massage", "oily-skin", "dandruff"] as const)
      for (const situation of SITUATIONS)
        for (const r of ask({ goal, situations: [situation], scent: "none" })) {
          expect(avoided(situation)).not.toContain(r.productId);
          expect(catalog.products.find((p) => p.id === r.productId)!.scent).not.toBe("strong");
        }
  });
  it("returns nothing rather than an oil the guide rules out", () =>
    expect(ask({ goal: "dandruff", situations: ["pregnancy"] })).toEqual([]));
});
