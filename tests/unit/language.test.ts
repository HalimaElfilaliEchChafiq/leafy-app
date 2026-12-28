import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { detectLanguage } from "@/core/language";
import { createMentionFinder, findOutsideOils, knownNameWords } from "@/core/mentions";
import { filterProducts, searchProducts } from "@/core/search";
import { allowedTypos, editDistance, fold, isCloseTo, latinDigits } from "@/core/text";
import { catalog, sections } from "../helpers";

const find = createMentionFinder(catalog.products);
const known = knownNameWords(catalog.products);
const ids = (query: string) => searchProducts(catalog.products, query).map((p) => p.id);

describe("text", () => {
  it("folds accents, case and Arabic variants", () => {
    expect(fold("  Pépins de RAISIN ! ")).toBe("pepins de raisin");
    expect(fold("زَيْتُ الأركان")).toBe("زيت الاركان");
    expect(latinDigits("٣٥ MAD")).toBe("35 MAD");
  });
  it("reads a letter and its sign typed as two characters", () => {
    expect(fold("\u0627\u0653\u0645\u0646")).toBe(fold("\u0622\u0645\u0646"));
    expect(fold("\u0627\u0654\u0637\u0641\u0627\u0644")).toBe(fold("أطفال"));
  });
  it("folding twice changes nothing", () =>
    fc.assert(
      fc.property(fc.string({ unit: "grapheme" }), (s) => fold(fold(s)) === fold(s)),
      {
        numRuns: 5000,
      },
    ));
  it("measures typos", () => {
    expect(editDistance("argan", "argan")).toBe(0);
    expect(editDistance("peppermint", "pepermint")).toBe(1);
    expect(editDistance("jojoba", "jojbo a".replace(" ", ""))).toBeLessThanOrEqual(2);
    expect(editDistance("castor", "catsor")).toBe(1);
    expect(editDistance("short", "a much longer word", 2)).toBe(3);
  });
  it("is symmetric and zero only for equal words", () => {
    const word = fc.string({ maxLength: 12 });
    fc.assert(
      fc.property(
        word,
        word,
        (a, b) =>
          editDistance(a, b) === editDistance(b, a) && (editDistance(a, b) === 0) === (a === b),
      ),
    );
  });
  it("does not forgive typos in short words", () => {
    expect(allowedTypos(4)).toBe(0);
    expect(isCloseTo("rose", "nose")).toBe(false);
    expect(isCloseTo("rosmary", "rosemary")).toBe(true);
  });
});

describe("language", () => {
  it.each([
    ["Which oil is good for my hair?", "en"],
    ["Quelle huile pour mes cheveux ?", "fr"],
    ["ما أفضل زيت للشعر؟", "ar"],
    ["wach zit argan mzyana l cha3ri", "ar"],
    ["واش كاين Argan oil؟", "ar"],
    ["huile d'argan prix", "fr"],
    ["argan oil price", "en"],
  ])("reads %s as %s", (text, lang) => expect(detectLanguage(text)).toBe(lang));
  it("keeps the language of the conversation when a message has no clue", () => {
    expect(detectLanguage("argan", "fr")).toBe("fr");
    expect(detectLanguage("30", "ar")).toBe("ar");
  });
});

describe("oils named by the customer", () => {
  it.each([
    ["a bit of tea tre in her shampoo", ["tea-tree"]],
    ["Can I use tea tree oil?", ["tea-tree"]],
    ["bitter almond or sweet almond?", ["bitter-almond", "sweet-almond"]],
    ["huile de pepins de raisin", ["grapeseed"]],
    ["rosmary oil", ["rosemary"]],
    ["زيت النعناع والقرنفل", ["peppermint", "clove"]],
    ["بالخروع", ["castor"]],
    ["I am a sage person", []],
    ["huile de lin", ["flaxseed"]],
    ["azir", ["rosemary"]],
    ["almond oil", ["sweet-almond"]],
  ])("%s", (text, expected) => expect(find(text)).toEqual(expected));
  it("finds every product by its own name in three languages", () => {
    for (const p of catalog.products) {
      expect(find(`${p.name.en} oil`), p.name.en).toEqual([p.id]);
      expect(find(`huile ${p.name.fr}`), p.name.fr).toEqual([p.id]);
      expect(find(`زيت ${p.name.ar}`), p.name.ar).toEqual([p.id]);
      expect(findOutsideOils(`Do you have ${p.name.en} oil?`, known), p.name.en).toEqual([]);
    }
  });
  it.each([
    ["Do you have lavender oil?", "lavender"],
    ["huile d'olive", "olive"],
    ["زيت الأفوكادو", "avocado"],
    ["do you sell tamanu oil", "tamanu"],
    ["huile de tamanu", "tamanu"],
    ["هل لديكم زيت التامانو؟", "التامانو"],
  ])("notices that %s is not sold", (text, name) =>
    expect(findOutsideOils(text, known)).toEqual([name]),
  );
  it("finds no unknown oil anywhere in the guide", () => {
    for (const { body } of sections)
      for (const line of body.split(/\n|(?<=[.؟?])\s/))
        expect(findOutsideOils(line, known), line).toEqual([]);
  });
  it.each([
    "a good hair oil",
    "which natural oil",
    "une huile de massage",
    "زيت للشعر",
    "body oil",
    "infused oils",
    "أي زيت تنصحون به لأطراف الشعر الجافة؟",
    "ما الزيت المناسب للبشرة الدهنية؟",
    "هل عندكم زيت مناسب للشعر؟",
  ])("does not take %s for a plant", (text) => {
    expect(findOutsideOils(text, known)).toEqual([]);
  });
});

describe("ordinary words next to oil", () => {
  it.each([
    "Quelle huile de la gamme pour cheveux secs ?",
    "Une huile de la marque ?",
    "Which moisturizing oil for dry skin?",
    "A cheaper oil please",
    "Is there a soothing oil or a hair growth oil?",
  ])("finds no oil in: %s", (text) => {
    expect(find(text)).toEqual([]);
    expect(findOutsideOils(text, known)).toEqual([]);
  });
});

describe("search", () => {
  it("finds names with typos, in three languages", () => {
    expect(ids("argna")[0]).toBe("argan");
    expect(ids("figue de barbarie")[0]).toBe("prickly-pear-seed");
    expect(ids("الأركان")[0]).toBe("argan");
    expect(ids("Melaleuca")).toEqual(["tea-tree"]);
  });
  it("keeps the oil in sight while a name with a mistake is typed", () => {
    for (const typed of ["jo", "jojj", "jojjo", "jojjob", "jojjoba"])
      expect(ids(typed)).toContain("jojoba");
  });
  it("finds oils by need, and puts names first", () => {
    expect(ids("dandruff")).toEqual(["tea-tree"]);
    expect(ids("rose")[0]).toBe("rose");
  });
  it("returns everything for an empty query and nothing for nonsense", () => {
    expect(ids("  oil ")).toHaveLength(29);
    expect(ids("xqzwv")).toEqual([]);
    expect(ids("argan xqzwv")).toEqual([]);
  });
  it("combines filters", () => {
    const list = filterProducts(catalog.products, {
      concerns: ["dry-hair", "nails"],
      formats: ["jar-30"],
    });
    expect(list.map((p) => p.id)).toEqual(["coconut", "shea-butter"]);
    expect(filterProducts(catalog.products, {})).toHaveLength(29);
    expect(filterProducts(catalog.products, { kinds: ["essential"] })).toHaveLength(7);
  });
});
