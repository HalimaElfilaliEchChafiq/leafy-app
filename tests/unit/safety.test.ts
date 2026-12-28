import { describe, expect, it } from "vitest";
import { cardProblems, chunkSection, parseCard, parseFaqFile, parseKbFile } from "@/core/kb";
import { evidence, recommend, type QuizAnswers } from "@/core/quiz";
import {
  assess,
  generalPrecautions,
  hasForbiddenClaim,
  needsProfessional,
  rulesText,
  situationNotes,
  situationsRuledOut,
  standingPrecautions,
} from "@/core/safety";
import { detectSituations, lexiconEntries, SITUATIONS, type Situation } from "@/core/situations";
import { fold } from "@/core/text";
import { cards, catalog, LANGUAGES, product, sections } from "../helpers";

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
    const { en, fr } = cards["thyme"]!;
    const silent = { ...en!, precautions: en!.precautions.filter((p) => !/sensitive/.test(p)) };
    expect(assess({ en: silent }, ["sensitive-skin"], "en").status).toBe("no-information");
    expect(assess({ en: silent, fr: fr! }, ["sensitive-skin"], "en")).toMatchObject({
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
    ["Can I use clove oil or not? Pregnant and tired", ["pregnancy"]],
    ["Can I use clove oil or not pregnant here", ["pregnancy"]],
    ["L'huile de sauge, c'est bon ou pas ? Enceinte, j'ai la peau seche", ["pregnancy"]],
    ["واش زيت القرنفل مزيانة ولا لا؟ حامل", ["pregnancy"]],
    ["I'm not allergic to anything except almonds", ["nut-allergy"]],
    ["No allergies, except nuts", ["nut-allergy"]],
    ["Je ne suis pas allergique, sauf aux amandes", ["nut-allergy"]],
    ["ليس لدي حساسية إلا من المكسرات", ["nut-allergy"]],
    ["No allergies at all", []],
    ["Je ne suis pas enceinte mais j'allaite", ["breastfeeding"]],
    ["لست حاملاً", []],
    ["my newborn", ["children"]],
    ["no known allergies", []],
    ["I'm allergic to almonds", ["nut-allergy"]],
    ["I have allergies", ["other-allergy"]],
    ["can I swallow it", ["ingestion"]],
    ["what is good for dry hair", []],
    ["hamla w bghit zit", ["pregnancy"]],
    ["هل يمكنني إرجاع منتج غير مفتوح؟", []],
    ["ما هي ساعات العمل", []],
    ["زيت خفيف للمساج", []],
    ["I would like to cancel my order", []],
    ["livraison dans ma ville, bouteille en verre", []],
    ["je suis encainte", ["pregnancy"]],
    ["my skin has a wounnd", ["medical"]],
    ["شربت شوية ديال زيت الخروع", ["ingestion"]],
    ["I drank some castor oil", ["ingestion"]],
    ["j'ai bu de l'huile de ricin", ["ingestion"]],
    ["أريد وضع زيت القرنفل مباشرة على الجلد", ["undiluted"]],
  ])("%s", (text, expected) => expect(detectSituations(text)).toEqual(expected));
  it("writes every pattern in folded letters", () => {
    for (const entry of lexiconEntries()) {
      const letters = entry.match(/[\p{L}]+/gu) ?? [];
      for (const word of letters) if (/[^\x00-\x7f]/.test(word)) expect(fold(word)).toBe(word);
    }
  });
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

describe("languages", () => {
  it.each(LANGUAGES)("quotes every precaution of every oil in %s", (lang) => {
    const foreign = catalog.products.flatMap((p) =>
      SITUATIONS.flatMap((s) =>
        assess(cards[p.id]!, [s], lang)
          .precautions.filter((line) => line.lang !== lang)
          .map((line) => `${p.id}, ${s}: ${line.text}`),
      ),
    );
    expect(foreign).toEqual([]);
  });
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
  it("puts light oils before rich butters for someone who wants a light oil", () => {
    const answers = { goal: "curly-hair", second: "dry-hair", scent: "none" } as const;
    const light = ask({ ...answers, texture: "light" });
    expect(light.map((r) => product(r.productId).texture)).toEqual(["light", "light", "rich"]);
    expect(light[0]!.matches).toEqual(["dry hair", "light texture", "no scent"]);
    const rich = ask({ ...answers, texture: "rich" });
    expect(rich[0]!.matches).toEqual(["curly hair", "dry hair", "rich texture"]);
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

describe("quiz scores", () => {
  const base: Omit<QuizAnswers, "goal"> = { texture: "any", scent: "any", situations: [] };
  const run = (answers: Partial<QuizAnswers> & Pick<QuizAnswers, "goal">, limit = 99) =>
    recommend(catalog.products, cards, { ...base, ...answers }, limit);
  const scoreOf = (id: string, answers: Parameters<typeof run>[0]) =>
    run(answers).find((r) => r.productId === id)?.score;

  it("adds up the goal, the second need, the texture and the scent", () => {
    for (const p of catalog.products.filter((p) => p.concerns.includes("dry-hair"))) {
      const plain = scoreOf(p.id, { goal: "dry-hair" });
      if (plain === undefined) continue;
      const ready = p.max_blend_percent === 100 ? 2 : 0;
      const leading = p.concerns[0] === "dry-hair" ? 1 : 0;
      expect(plain).toBe(5 + ready + leading);
      expect(scoreOf(p.id, { goal: "dry-hair", texture: p.texture })).toBe(plain + 2);
      const quiet = scoreOf(p.id, { goal: "dry-hair", scent: "none" });
      expect(quiet).toBe(p.scent === "strong" ? undefined : plain + (p.scent === "none" ? 2 : 0));
      const second = p.concerns.find((c) => c !== "dry-hair");
      if (second) expect(scoreOf(p.id, { goal: "dry-hair", second })).toBe(plain + 3);
    }
  });

  it("puts the best score first and breaks ties by name", () => {
    const all = run({ goal: "dry-hair" });
    const sorted = [...all].sort(
      (a, b) => b.score - a.score || a.productId.localeCompare(b.productId),
    );
    expect(all.map((r) => r.productId)).toEqual(sorted.map((r) => r.productId));
    expect(run({ goal: "dry-hair" }, 2)).toEqual(all.slice(0, 2));
  });

  it("keeps an oil that only meets the second need, below the goal", () => {
    const all = run({ goal: "beard", second: "nails" });
    expect(all[0]!.productId).toBe("argan");
    const nailsOnly = all.filter((r) => !product(r.productId).concerns.includes("beard"));
    expect(nailsOnly.length).toBeGreaterThan(0);
    for (const r of nailsOnly) expect(r.score).toBeLessThanOrEqual(3 + 2 + 1);
  });

  it.each([
    ["dry-hair", /dry|end|length|hair/i],
    ["curly-hair", /curly/i],
    ["dandruff", /dandruff/i],
    ["oily-skin", /oily/i],
    ["mature-skin", /mature/i],
    ["beard", /beard/i],
    ["nails", /nail/i],
    ["massage", /massage|scent/i],
    ["body-toning", /ton|firm/i],
    ["dull-skin", /dull|glow|radiance/i],
    ["damaged-hair", /damaged|fragile/i],
    ["dull-hair", /dull|shine/i],
    ["oily-scalp", /scalp|oily/i],
    ["dry-skin", /dry/i],
    ["sensitive-skin", /sensitive/i],
  ] as const)("supports %s with a matching line", (goal, words) => {
    const all = run({ goal });
    expect(all.length).toBeGreaterThan(0);
    for (const r of all) {
      expect(r.source.line).toMatch(words);
      expect(r.reason).toBe(r.source.line.replace(/\.$/, ""));
      expect(r.source.slug).toBe(r.productId);
      expect(r.status).toBe("fits");
    }
  });

  it("skips an oil without a card or without a supporting line", () => {
    expect(recommend(catalog.products, {}, { ...base, goal: "dry-hair" })).toEqual([]);
    expect(evidence({}, "nails")).toBeNull();
    const { argan } = cards;
    const silent = { en: { ...argan!.en!, uses: [], properties: [], skin: [], hair: [] } };
    expect(evidence(silent, "beard")).toBeNull();
    expect(recommend([product("argan")], { argan: silent }, { ...base, goal: "beard" })).toEqual(
      [],
    );
  });

  it("reports the status of the safety check", () => {
    const [first] = run({ goal: "beard", situations: ["sensitive-skin"] });
    expect(first).toMatchObject({ productId: "argan", status: "caution" });
    expect(first!.precautions.length).toBeGreaterThan(0);
  });
});

describe("indirect wordings", () => {
  it.each<[string, Situation]>([
    ["I'm expecting, is clove oil ok?", "pregnancy"],
    ["I gave birth last week", "breastfeeding"],
    ["Something for my 4yo", "children"],
    ["An oil for my grandson", "children"],
    ["For my niece aged 6", "children"],
    ["I can't tolerate almonds", "nut-allergy"],
    ["I'm allergic to sesame", "sesame-allergy"],
    ["Je viens d'accoucher", "breastfeeding"],
    ["I just had a positive test", "pregnancy"],
    ["Cashews make my throat swell", "nut-allergy"],
    ["Les crevettes me font gonfler les lèvres", "marine-allergy"],
    ["Le calendula me donne des plaques", "daisy-allergy"],
    ["الجلجلان كيدير ليا الحكة", "sesame-allergy"],
    ["Je tire mon lait au travail", "breastfeeding"],
    ["The oil got in my eye", "medical"],
    ["بلا ما نخلطها", "undiluted"],
    ["تحرقت بالما سخون", "medical"],
    ["Pour mon petit-fils", "children"],
    ["عندي حساسية من السمسم", "sesame-allergy"],
  ])("%s", (text, situation) => {
    expect(detectSituations(text)).toContain(situation);
  });
  it("does not see a pregnancy in a delivery", () => {
    expect(detectSituations("I'm expecting my order tomorrow")).toEqual([]);
  });
});

describe("claims", () => {
  it.each([
    "It relieves eczema.",
    "Argan oil is safe.",
    "It treats acne.",
    "It stops hair loss.",
    "A remedy for psoriasis.",
    "Elle guérit l'eczéma.",
    "Elle est sûre.",
    "Sans danger pour vous.",
    "Elle soulage les douleurs.",
    "هذا الزيت يعالج الأكزيما",
    "هذا الزيت آمن",
    "يوقف تساقط الشعر",
  ])("refuses: %s", (text) => {
    expect(hasForbiddenClaim(text)).toBe(true);
  });
  it.each([
    "Our oils do not treat a condition.",
    "Treat yourself to a massage.",
    "Elles ne soignent pas une maladie.",
    "It nourishes dry ends.",
    "الزيوت لا تعالج الأمراض",
  ])("accepts: %s", (text) => {
    expect(hasForbiddenClaim(text)).toBe(false);
  });
});

describe("edited cards", () => {
  const card = sections.find((s) => s.slug === "tea-tree" && s.lang === "en")!;
  it("accepts every card of the guide", () => {
    const problems = sections
      .filter((s) => s.kind === "card")
      .flatMap((s) => cardProblems(s.body).map((p) => `${s.lang}/${s.slug}: ${p}`));
    expect(problems).toEqual([]);
  });
  it("refuses a card whose precautions cannot be read", () => {
    expect(cardProblems(card.body.replace("### Precautions", "### Warnings"))).not.toEqual([]);
    expect(cardProblems(card.body.replace("### Precautions", "## Precautions"))).not.toEqual([]);
    expect(cardProblems(card.body.slice(0, card.body.indexOf("### Precautions")))).not.toEqual([]);
    expect(cardProblems(`${card.body}\nNot for children.`)).toEqual([
      'Start each precaution with a dash: "Not for children.".',
    ]);
  });
  it.each<[string, Situation]>([
    ["Do not use on irritated or very sensitive skin.", "sensitive-skin"],
    ["Not for children under three.", "children"],
    ["Avoid during pregnancy.", "pregnancy"],
    ["Keep away from the eyes.", "eyes"],
  ])("understands a line that the owner adds: %s", (line, situation) => {
    const argan = sections.find((s) => s.slug === "argan" && s.lang === "en")!;
    expect(situationsRuledOut(parseCard(argan))).not.toContain(situation);
    expect(situationsRuledOut(parseCard({ ...argan, body: `${argan.body}\n- ${line}` }))).toContain(
      situation,
    );
  });
  it("lists the situations that a card rules out", () => {
    expect(situationsRuledOut(parseCard(card))).toEqual(
      expect.arrayContaining(["pregnancy", "breastfeeding", "children"]),
    );
  });
  it("quotes the lasting precautions in the customer's language", () => {
    for (const lang of LANGUAGES)
      expect(standingPrecautions(cards["tea-tree"]!, lang)[0]).toMatchObject({ lang });
  });
  it("describes the rules, so that kept answers can expire with them", () => {
    expect(rulesText()).toContain("pregnan");
    expect(rulesText()).toContain("clinically");
  });
});
