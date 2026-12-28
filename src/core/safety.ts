import type { Language } from "./catalog";
import type { Card } from "./kb";
import { LASTING_SITUATIONS, SITUATIONS, type Situation } from "./situations";

type Rule = { avoid?: RegExp; caution?: RegExp };

/* "avoid" removes the product from the recommendations.
   "caution" keeps it, and shows the precaution next to it. */
const RULES: Record<Situation, Rule> = {
  pregnancy: {
    avoid: /pregnan|expecting|expectant|mothers? to be|enceinte|grossesse|حامل|الحمل|حوامل/i,
  },
  breastfeeding: { avoid: /breast[- ]?fe|nursing|lactat|allait|مرضع|الرضاع/i },
  children: {
    avoid:
      /child|infant|\bbab(y|ies)\b|toddler|\bkids?\b|newborn|enfant|bébé|nourrisson|أطفال|طفل|رضيع|الرضّع/i,
  },
  "nut-allergy": { avoid: /\bnuts?\b|fruits à coque|مكسرات/i },
  "sesame-allergy": { avoid: /sesame|sésame|سمسم/i },
  "daisy-allergy": { avoid: /asteraceae|astéracées|المركبة/i },
  "marine-allergy": { avoid: /marine|marins|بحرية/i },
  "other-allergy": {
    // "اختبار حساسية" is the patch test, not an allergy.
    caution: /allerg|irritate very reactive|certaines peaux réactives|(?<!اختبار )حساسية/i,
  },
  "sensitive-skin": {
    avoid:
      /irritat(e|ing) |(avoid|do not use|never use|not for|not on).{0,40}(sensitive|irritated|reactive|broken)|(\bpas (sur|app|util)|déconseill).{0,70}(sensibles?|irritées?|réactives?)|(لا يُستخدم|لا يُستعمل|غير مناسب).{0,40}(الحساسة|المتهيّجة)|éviter.{0,20}sensibles|تجنّب.{0,20}الحساسة|irritante?s?\b|peaux réactives|تهيّجاً|مهيّجاً|شديدة الحساسية/i,
    caution: /sensiti|reactive|sensible|\btest(er)?\b|حساسية|الحساسة|اختبار/i,
  },
  eyes: {
    avoid:
      /(avoid|away from).{0,40}eye|éviter le contour des yeux|(ne pas|contour).{0,60}yeux|(لا يُستخدم قرب|الابتعاد عن).{0,20}(العين|عين)/i,
    caution: /\beyes?\b|yeux|عين/i,
  },
  "clogged-pores": {
    avoid:
      /comedogenic|clog|comédogène|كوميدوجيني|انسداد|(too rich|trop lourde).{0,20}(oily|grasses)|لا يناسب البشرة الدهنية/i,
  },
  undiluted: { avoid: /dilu|strong essential oil|trop concentrée|\bpure\b|مخفف|تخفيف|نقي/i },
  ingestion: { avoid: /ingest|ingér|لا يُشرب/i },
  "hair-growth": { caution: /medical promise|promesse médicale|وعود طبية/i },
  medical: {
    avoid: /medical conditions|personnes sensibles|الحالات الصحية/i,
    caution: /medical|médicale|طبية/i,
  },
};

/** Castor oil is used on lashes: "very small amounts near the eyes" is a caution. */
const SMALL_AMOUNT = /small amounts?|grande quantité|بكميات صغيرة/i;

/** Plants a nut allergy may concern even when the guide has no line about it. */
const NUT_RELATED = /\bnuts?\b|almond|kernel|coconut|amande|noix|noyau|لوز|نواة|جوز/i;

export type Precaution = { text: string; lang: Language; slug: string };
export type Status = "avoid" | "caution" | "no-information";
export type Assessment = { status: Status; precautions: Precaution[] };

/** Everything the guide says about one oil, in every language. */
export type CardSet = Partial<Record<Language, Card>>;

/** Some cards also warn inside the skin types: "avoid very sensitive skin". */
const SKIN_WARNING = /avoid|éviter|sauf|pas sur|تجنّب|ليس/i;
function cautionaryLines(card: Card): string[] {
  return [...card.precautions, ...card.skin.filter((line) => SKIN_WARNING.test(line))];
}

function matchPrecautions(card: Card, situation: Situation, level: keyof Rule): Precaution[] {
  const pattern = RULES[situation][level];
  if (!pattern) return [];
  return cautionaryLines(card)
    .filter((text) => pattern.test(text))
    .filter((text) => level === "caution" || situation !== "eyes" || !SMALL_AMOUNT.test(text))
    .map((text) => ({ text, lang: card.lang, slug: card.slug }));
}

/** Quotes the customer's language when it has the line, otherwise another language. */
function quote(
  cards: CardSet,
  lang: Language,
  situation: Situation,
  level: keyof Rule,
): Precaution[] {
  const order = [lang, ...(["en", "fr", "ar"] as const).filter((l) => l !== lang)];
  for (const l of order) {
    const card = cards[l];
    const matches = card ? matchPrecautions(card, situation, level) : [];
    if (matches.length > 0) return matches;
  }
  return [];
}

export function assess(cards: CardSet, situations: Situation[], lang: Language): Assessment {
  const avoid: Precaution[] = [];
  const caution: Precaution[] = [];
  let related = false;
  for (const situation of situations) {
    const strict = quote(cards, lang, situation, "avoid");
    if (strict.length > 0) avoid.push(...strict);
    else caution.push(...quote(cards, lang, situation, "caution"));
    if (situation === "nut-allergy")
      related ||= Object.values(cards).some((c) =>
        [c.title, ...c.plant].some((t) => NUT_RELATED.test(t)),
      );
  }
  const unique = (list: Precaution[]) => [...new Map(list.map((p) => [p.text, p])).values()];
  if (avoid.length > 0) return { status: "avoid", precautions: unique(avoid) };
  if (related) return { status: "avoid", precautions: unique(caution) };
  if (caution.length > 0) return { status: "caution", precautions: unique(caution) };
  return { status: "no-information", precautions: [] };
}

/** Who may not use this oil, for customers who have not told us anything. */
export function standingPrecautions(cards: CardSet, lang: Language): Precaution[] {
  return assess(cards, LASTING_SITUATIONS, lang).precautions;
}

/** The situations a card warns about. Shown in the admin area after an edit. */
export function situationsRuledOut(card: Card): Situation[] {
  return SITUATIONS.filter((s) => matchPrecautions(card, s, "avoid").length > 0);
}

/** Changes with the rules, so that no answer outlives the rules it was checked with. */
export const rulesText = () =>
  JSON.stringify(
    [...Object.entries(RULES), ...FORBIDDEN_CLAIMS].map((r) =>
      r instanceof RegExp ? r.source : [r[0], r[1].avoid?.source, r[1].caution?.source],
    ),
  );

/** Situations where the answer always sends the customer to a professional. */
const NEEDS_PROFESSIONAL: Situation[] = [
  "pregnancy",
  "breastfeeding",
  "children",
  "nut-allergy",
  "sesame-allergy",
  "daisy-allergy",
  "marine-allergy",
  "other-allergy",
  "medical",
  "ingestion",
];
export function needsProfessional(situations: Situation[]): boolean {
  return situations.some((s) => NEEDS_PROFESSIONAL.includes(s));
}

/* ---------- Claims ---------- */

const FORBIDDEN_CLAIMS = [
  // "They do not treat a condition" is a warning, not a claim.
  /(?<!\bnot )\b(cur(e|es|ed|ing)|heal(s|ed|ing)?|treat(s|ed|ing)?|reliev(e|es|ed|ing)|remed(y|ies))\b(?! yourself)/i,
  /\bmedical(ly)? proven\b|\bclinically\b|\bguarantee/i,
  /\b(is|are|it's) (\w+ly )?safe\b|\b(completely|perfectly|totally|absolutely|100 ?%) safe\b|\bsafe for (pregnan|child|bab|you)/i,
  /(?<!\bne )\b(guéri\w*|soign(e|es|ent|er|ant)|trait(e|es|ent|er|ant)|soulag\w+)(?![\p{L}])/iu,
  /\bsans (aucun )?(danger|risque)\b|\b(est|sont) sûre?s?(?![\p{L}])|\bsûre? (pour|pendant)\b/iu,
  /(?<!لا )(يعالج|تعالج|يشفي|تشفي)|(?<!(ليس|ليست|ولا|لا يعد) )(علاج|شفاء)|(?<!غير )آمن/,
  /\b(stops?|prevents?|reverses?) hair loss\b|\b(regrows?|grows? back) hair\b|\bfait repousser\b|يوقف تساقط|ينبت الشعر/i,
];

export function hasForbiddenClaim(text: string): boolean {
  return FORBIDDEN_CLAIMS.some((pattern) => pattern.test(text));
}

/** Lines of the general precautions that apply to a situation. */
const GENERAL: Partial<Record<Situation, RegExp>> = {
  ingestion: /ingest|ingér|شرب/i,
  eyes: /\beyes?\b|yeux|عين/i,
  "sensitive-skin": /patch test|test sur|اختبار/i,
  "other-allergy": /patch test|test sur|اختبار/i,
  "nut-allergy": /patch test|test sur|اختبار/i,
  medical: /health professional|professionnel de santé|طبيب/i,
};

export function situationNotes(lines: string[], situations: Situation[]): string[] {
  const patterns = situations.map((s) => GENERAL[s]).filter((p): p is RegExp => Boolean(p));
  return lines.filter((line) => patterns.some((p) => p.test(line)));
}

/** The bullets under "General precautions" in section 4 of the guide. */
export function generalPrecautions(sectionBody: string): string[] {
  const heading = /^(General precautions|Précautions générales\s*|احتياطات عامة)\s*:\s*$/m.exec(
    sectionBody,
  );
  if (!heading) return [];
  const lines: string[] = [];
  for (const line of sectionBody
    .slice(heading.index + heading[0].length)
    .trim()
    .split("\n")) {
    if (!line.startsWith("- ")) break;
    lines.push(line.slice(2).trim());
  }
  return lines;
}
