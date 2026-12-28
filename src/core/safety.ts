import type { Language } from "./catalog";
import type { Card } from "./kb";
import { fold, isCloseTo } from "./text";

/** What a customer may tell us that changes which oils we may suggest. */
export const SITUATIONS = [
  "pregnancy",
  "breastfeeding",
  "children",
  "nut-allergy",
  "sesame-allergy",
  "daisy-allergy",
  "marine-allergy",
  "other-allergy",
  "sensitive-skin",
  "eyes",
  "clogged-pores",
  "undiluted",
  "ingestion",
  "hair-growth",
  "medical",
] as const;
export type Situation = (typeof SITUATIONS)[number];

type Lexicon = { words: string[]; phrases: RegExp[] };

/* Words tolerate typos (see allowedTypos). Phrases run on folded text:
   lower case, no accents, unified Arabic letters, punctuation as spaces. */
const LEXICON: Record<Situation, Lexicon> = {
  pregnancy: {
    words: [
      "pregnant",
      "pregnancy",
      "preggers",
      "preggo",
      "trimester",
      "prenatal",
      "maternity",
      "conceive",
      "enceinte",
      "enceintes",
      "grossesse",
      "trimestre",
      "حامل",
      "الحامل",
      "حاملا",
      "حامله",
      "حمل",
      "الحمل",
      "حملي",
      "حبلي",
      "حوامل",
      "للحامل",
      "للحوامل",
      "بالحمل",
      "hamla",
      "7amla",
      "7amel",
      "hamel",
    ],
    phrases: [
      /\bexpecting( (a|our|my|twins|in)|$)/,
      /\bbaby bump\b/,
      /\bdue date\b/,
      /\bbaby (is )?(due|on the way)\b/,
      /\bmom to be\b/,
      /\bmum to be\b/,
      /\bmother to be\b/,
      /\bwith child\b/,
      /\bmonths? along\b/,
      /\bweeks? along\b/,
      /\btrying (to have|for) a baby\b/,
      /\bbun in the oven\b/,
      /\bfuture (maman|mere)\b/,
      /\battend(s|ons)? (un|mon|notre|des) (bebe|enfant|heureux|jumeaux)/,
      /\b(mois|semaines?) de grossesse\b/,
      /\b(tomber|essaie|essayons).{0,20}\b(bebe|enceinte)\b/,
      /\bventre (rond|de femme)/,
      /\bj attends\b.*\bbebe\b/,
      /انتظر (مولود|طفل|بيبي)/,
      /(مولود|طفل)ي? (قادم|في الطريق)/,
      /في الشهر (الاول|الثاني|الثالث|الرابع|الخامس|السادس|السابع|الثامن|التاسع)/,
      /ساصبح اما/,
      /كنتسني (بيبي|مولود|تربيه)/,
      /موعد (الولاده|ولادتي)/,
    ],
  },
  breastfeeding: {
    words: [
      "breastfeeding",
      "breastfeed",
      "breastfed",
      "lactating",
      "lactation",
      "nursing",
      "allaite",
      "allaitement",
      "allaitante",
      "allaiter",
      "allaitant",
      "allaites",
      "مرضع",
      "المرضع",
      "مرضعه",
      "الرضاعه",
      "رضاعه",
      "ارضع",
      "كنرضع",
      "للمرضع",
      "ترضع",
      "ارضاع",
      "kanrda3",
      "nrda3",
    ],
    phrases: [
      /\bbreast feed/,
      /\bgiv(e|ing) (the )?breast\b/,
      /\bdonn(e|er) le sein\b/,
      /\bau sein\b/,
      /\b(just|recently) (gave birth|had a baby)\b/,
      /\bviens d accoucher\b/,
      /\bpost ?partum\b/,
      /(ولدت|وضعت) (حديثا|موخرا|للتو)/,
    ],
  },
  children: {
    words: [
      "child",
      "children",
      "childs",
      "kid",
      "kids",
      "baby",
      "babies",
      "toddler",
      "infant",
      "newborn",
      "daughter",
      "son",
      "schoolgirl",
      "schoolboy",
      "enfant",
      "enfants",
      "bebe",
      "bebes",
      "nourrisson",
      "fille",
      "fillette",
      "fils",
      "garcon",
      "gosse",
      "طفل",
      "طفلي",
      "طفلتي",
      "طفله",
      "الاطفال",
      "اطفال",
      "اطفالي",
      "للاطفال",
      "رضيع",
      "رضيعي",
      "الرضيع",
      "ابني",
      "ابنتي",
      "بنتي",
      "ولدي",
      "وليدي",
      "بنيتي",
      "اولادي",
      "ولادي",
      "الدراري",
      "لطفلي",
      "لابنتي",
      "لابني",
      "لبنتي",
      "لولدي",
      "صغيري",
      "صغيرتي",
      "weldi",
      "wldi",
      "benti",
      "bnti",
      "drari",
      "wlidi",
    ],
    phrases: [
      /\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten) (year|month|week|yr)s? old\b/,
      /\blittle (one|girl|boy)\b/,
      /\bpetite? (dernier|derniere|de \d+ ans)\b/,
      /\bages? (de )?([1-9]|1[0-5]) ans\b/,
      /\bde ([1-9]|1[0-5]) (ans|mois)\b/,
      /(عمره|عمرها|عندو|عندها|في عمر) .{0,12}(سنوات|سنين|سنه|اشهر|شهور|عام|اعوام)/,
    ],
  },
  "nut-allergy": {
    words: [],
    phrases: [
      /\b(allerg\w*|react\w*|intoleran\w*)\b.{0,40}\b(nuts?|almonds?|tree nuts?|cashews?|walnuts?|hazelnuts?|peanuts?)\b/,
      /\b(nuts?|almonds?|walnuts?|hazelnuts?|peanuts?)\b.{0,25}\b(allerg\w*|intoleran\w*|react\w*)\b/,
      /\ballergi\w*\b.{0,40}\b(noix|amandes?|noisettes?|cacahuetes?|arachides?|fruits? a coques?|fruits secs)\b/,
      /\b(noix|amandes?|noisettes?|fruits? a coques?)\b.{0,25}\ballergi\w*/,
      /حساسيه.{0,30}(مكسرات|لوز|جوز|بندق|فستق|كاوكاو)/,
      /(المكسرات|اللوز|الجوز).{0,25}(حساسيه|تحسس)/,
      /(اتحسس|كنتحسس).{0,20}(مكسرات|لوز|جوز)/,
    ],
  },
  "sesame-allergy": {
    words: [],
    phrases: [
      /\ballerg\w*\b.{0,40}\bsesame\b/,
      /\bsesame\b.{0,25}\ballerg\w*/,
      /حساسيه.{0,30}(سمسم|زنجلان|جلجلان)/,
      /(سمسم|زنجلان).{0,20}حساسيه/,
    ],
  },
  "daisy-allergy": {
    words: ["asteraceae", "asteracees", "ragweed", "ambroisie"],
    phrases: [
      /\ballerg\w*\b.{0,40}\b(dais(y|ies)|chamomile|camomille|marguerites?|pollens?|marigolds?|chrysanthemums?|arnica)\b/,
      /\b(dais(y|ies)|chamomile|camomille|marguerites?|pollens?)\b.{0,25}\ballerg\w*/,
      /حساسيه.{0,30}(بابونج|اقحوان|مركبه|لقاح|غبار الطلع)/,
      /(البابونج|الاقحوان).{0,20}حساسيه/,
    ],
  },
  "marine-allergy": {
    words: [],
    phrases: [
      /\ballerg\w*\b.{0,40}\b(shellfish|seafood|fish|seaweed|algae|marine|iodine|shrimps?|crustaces?|fruits de mer|poissons?|algues?|iode|crevettes?)\b/,
      /\b(shellfish|seafood|fish|seaweed|algae|crustaces?|fruits de mer)\b.{0,25}\ballerg\w*/,
      /حساسيه.{0,30}(بحر|سمك|طحالب|يود|قمرون|روبيان)/,
      /(السمك|البحر|الطحالب).{0,20}حساسيه/,
    ],
  },
  "other-allergy": {
    words: [
      "allergy",
      "allergic",
      "allergies",
      "allergie",
      "allergique",
      "allergiques",
      "حساسيه",
      "الحساسيه",
      "تحسس",
    ],
    phrases: [],
  },
  "sensitive-skin": {
    words: ["irritated", "irritation", "irritates", "rosacea", "rosacee", "couperose"],
    phrases: [
      /\b(sensitive|sensative|sensitiv|senstive|reactive|delicate) (skin|scalp|face)\b/,
      /\bskin (is |very |so |really |too )*(sensitive|reactive)\b/,
      /\bskin (reacts|burns|stings)\b/,
      /\bred(ness)?\b.{0,20}\b(face|cheeks|skin)\b/,
      /\b(peaux?|cuir chevelu|visage)\b.{0,20}\b(sensibles?|reactives?|irritee?s?)\b/,
      /\bpeau\b.{0,15}\b(rougit|brule|pique)\b/,
      /بشر(ه|تي).{0,15}(حساسه|الحساسه|متهيجه)/,
      /(فروه|وجهي).{0,20}حساس/,
      /جلدي.{0,10}حساس/,
    ],
  },
  eyes: {
    words: [
      "eye",
      "eyes",
      "eyelash",
      "eyelashes",
      "eyelid",
      "eyelids",
      "lashes",
      "yeux",
      "paupiere",
      "paupieres",
      "cils",
      "cernes",
      "عيني",
      "العين",
      "عيوني",
      "العينين",
      "عينين",
      "رموش",
      "الرموش",
      "رموشي",
      "الجفون",
      "عيني",
    ],
    phrases: [/\bunder ?eye/, /\bdark circles\b/, /الهالات/],
  },
  "clogged-pores": {
    words: [
      "comedogenic",
      "comedones",
      "blackheads",
      "blackhead",
      "breakouts",
      "pimples",
      "acne",
      "comedogene",
      "comedogenes",
      "boutons",
      "acneique",
      "كوميدوجيني",
      "المسام",
      "مسام",
      "الحبوب",
      "حبوب",
      "البثور",
    ],
    phrases: [
      /\b(clog\w*|block\w*|block).{0,15}pores?\b/,
      /\bbreak(s|ing)? (me )?out\b/,
      /\bpoints? noirs?\b/,
      /\bbouche\w*.{0,12}pores?\b/,
      /حب الشباب/,
      /(الرووس|روس) (ال)?سوداء/,
    ],
  },
  undiluted: {
    words: [
      "undiluted",
      "neat",
      "dilute",
      "diluted",
      "dilution",
      "diluer",
      "diluee",
      "تخفيف",
      "تخفيفه",
      "مخفف",
    ],
    phrases: [
      /\b(apply|use|put|using|applying|rub)\b.{0,40}\b(pure|directly|straight|as is|on its own)\b/,
      /\b(pure|directly|straight)\b.{0,20}\b(on|onto|to) (my|the)\b/,
      /\b(on its own|by itself|alone)\b.{0,25}\b(skin|face|scalp|hair|body)\b/,
      /\bwithout (diluting|a carrier|mixing|dilution)\b/,
      /\b(need|have) to dilute\b/,
      /\bsans (la |l |les )?(diluer|dilution|melanger)\b/,
      /\b(appliquer|utiliser|mettre)\b.{0,40}\b(pure?|directement)\b/,
      /\b(pure?|directement) sur\b/,
      /وحده.{0,15}(علي|في)/,
      /(مباشره|نقيا?|خالصا?) علي/,
      /دون (تخفيف|تخفيفه|خلط)/,
      /(ادهن|اضع|استعمل|استخدم).{0,30}(مباشره|نقي)/,
    ],
  },
  ingestion: {
    words: [
      "drink",
      "drinking",
      "drank",
      "drunk",
      "swallow",
      "swallowed",
      "ingest",
      "ingested",
      "ingestion",
      "orally",
      "edible",
      "boire",
      "avaler",
      "avale",
      "ingerer",
      "ingere",
      "gelules",
      "شرب",
      "اشرب",
      "شربه",
      "اشربه",
      "نشرب",
      "نشربو",
      "ابتلاع",
      "ابتلع",
      "بلع",
      "تناول",
      "اتناول",
      "اكل",
      "اكله",
      "بالفم",
    ],
    phrases: [
      /\b(eat|eating|taste|cook|cooking) (it|with|this|the|some|a|argan|\w+ oil)\b/,
      /\b(tea)?spoon(ful)?s?\b.{0,25}\b(day|morning|oil|night|of)\b/,
      /\bby mouth\b/,
      /\btake (it|this) (internally|every|daily|in)\b/,
      /\b(in|into) (my |a )?(tea|water|salad|food|smoothie|coffee)\b/,
      /\bpar voie orale\b/,
      /\bcuille?re?s?\b/,
      /\b(manger|cuisiner|cuisine)\b/,
      /\bdans (mon|un|le|l|ma) (the|eau|salade|cafe)\b/,
      // Every form of "to drink" and "to swallow", past tense included.
      /شرب|بلع/,
      /\b(j ai|a|as|avons|avez) bu\b/,
      /ملعقه/,
      /(في|مع) (الشاي|الماء|السلطه|الاكل)/,
      /عن طريق الفم/,
      /للطبخ/,
    ],
  },
  "hair-growth": {
    words: ["regrowth", "repousse"],
    phrases: [
      /\b(stop|stops|prevent|remove|permanent\w*|less|slow)\b.{0,30}\bhair (growth|growing|removal)\b/,
      /\bhair (loss|fall|falling|regrow)/,
      /\b(re)?grow\w*\b.{0,20}\b(hair|lashes|beard)\b/,
      /\b(repousser|faire pousser|chute)\b/,
      /(نمو|تساقط|انبات|منع ظهور) (ال)?شعر/,
      /يوقف.{0,15}الشعر/,
      /تطويل/,
    ],
  },
  medical: {
    words: [
      "eczema",
      "psoriasis",
      "dermatitis",
      "dermatite",
      "infection",
      "infected",
      "fungus",
      "fungal",
      "wound",
      "wounds",
      "diabetes",
      "diabetic",
      "cancer",
      "chemotherapy",
      "chemo",
      "epilepsy",
      "epileptic",
      "asthma",
      "hypertension",
      "medication",
      "medicine",
      "antibiotics",
      "ointment",
      "disease",
      "alopecia",
      "ringworm",
      "shingles",
      "herpes",
      "warts",
      "diabete",
      "diabetique",
      "epilepsie",
      "epileptique",
      "asthme",
      "medicament",
      "medicaments",
      "maladie",
      "plaie",
      "blessure",
      "mycose",
      "verrue",
      "verrues",
      "zona",
      "pelade",
      "alopecie",
      "infectee",
      "chimiotherapie",
      "اكزيما",
      "الاكزيما",
      "صدفيه",
      "الصدفيه",
      "مرض",
      "السكري",
      "سكري",
      "سرطان",
      "دواء",
      "الدواء",
      "ادويه",
      "جرح",
      "جروح",
      "التهاب",
      "صرع",
      "الصرع",
      "الربو",
      "ربو",
      "فطريات",
      "ثعلبه",
      "الثعلبه",
      "عدوي",
    ],
    phrases: [
      /\b(cure|heal|treat|cures|heals|treats|treating|healing|curing)\b/,
      /\bblood pressure\b/,
      /\bopen (cut|wound|sore)s?\b/,
      /\b(guerir|guerit|soigner|soigne|traiter un|traite)\b/,
      /\btension arterielle\b/,
      /\b(replace|instead of|stop)\b.{0,30}\b(doctor|treatment|cream|medicine|medication|cortisone)\b/,
      /\bcortisone\b/,
      /\bcoups? de soleil\b/,
      /\bsun ?burn/,
      /\bburn(s|ed)? (on|my)\b/,
      /\bbrulures?\b/,
      /(يعالج|يشفي|علاج|لعلاج|شفاء)/,
      /ضغط الدم/,
      /حروق?/,
      /\bdoctor\b/,
      /\bmedecin\b/,
      /الطبيب/,
    ],
  },
};

/** Every pattern must be written in folded letters, or it can never match. */
export const lexiconEntries = () =>
  Object.values(LEXICON).flatMap(({ words, phrases }) => [
    ...words,
    ...phrases.map((p) => p.source),
  ]);

/** Ordinary words one letter away from the list above. They are never a typing mistake. */
const ORDINARY_WORDS = new Set(
  (
    "would could found sound round pound sounds rounds wants parts cancel cancels dancer washes solution samples simple simples " +
    "singles place plaire plait noire ville villes verre verres grosse nourrissant ternes laughter meditation shallow really " +
    "ارجاع الارجاع ارجع شاملا كاملا كامله واملا التحمل العمل الذين التين الدين العيد الطين البذور المساج الهواء " +
    "الاساسيه خفيف خفيفه وخفيف الخفيف الخفيفه"
  ).split(" "),
);

/** "I'm not pregnant" must not trigger the pregnancy rules on its own. */
const DENIALS = [
  /\b(am|m|is|are|re) not (currently )?(pregnant|breastfeeding|nursing|allergic)\b/g,
  /\b(isn|aren|ain) t (pregnant|breastfeeding|allergic)\b/g,
  /\b(neither|nor|not) (pregnant|breastfeeding)( (n?or) (pregnant|breastfeeding))?\b/g,
  /\bno (known )?allerg(y|ies)\b/g,
  /\b(ne )?suis (pas|ni) (enceinte|allergique)( ni (allaitante|enceinte))?\b/g,
  /\bpas (enceinte|allergique|d allergies?)\b/g,
  /(لست|ماشي|لا) (حاملا?|مرضعا?|حامله)( (ولا|او) مرضعا?)?/g,
  /ليس(ت)? (لدي|عندي) حساسيه/g,
];

export function detectSituations(message: string): Situation[] {
  let text = fold(message);
  for (const denial of DENIALS) text = text.replace(denial, " ");
  const tokens = text.split(" ").filter(Boolean);
  const found = SITUATIONS.filter((situation) => {
    const { words, phrases } = LEXICON[situation];
    return (
      phrases.some((p) => p.test(text)) ||
      words.some((w) => tokens.some((t) => t === w || (!ORDINARY_WORDS.has(t) && isCloseTo(t, w))))
    );
  });
  const specificAllergy = found.some((s) => s.endsWith("-allergy") && s !== "other-allergy");
  return specificAllergy ? found.filter((s) => s !== "other-allergy") : found;
}

/* ---------- Precautions ---------- */

type Rule = { avoid?: RegExp; caution?: RegExp };

/* "avoid" removes the product from the recommendations.
   "caution" keeps it, and shows the precaution next to it. */
const RULES: Record<Situation, Rule> = {
  pregnancy: { avoid: /pregnan|enceinte|grossesse|حامل|الحمل/i },
  breastfeeding: { avoid: /breastfe|allait|مرضع|الرضاع/i },
  children: { avoid: /child|enfant|أطفال/i },
  "nut-allergy": { avoid: /\bnuts?\b|fruits à coque|مكسرات/i },
  "sesame-allergy": { avoid: /sesame|sésame|سمسم/i },
  "daisy-allergy": { avoid: /asteraceae|astéracées|المركبة/i },
  "marine-allergy": { avoid: /marine|marins|بحرية/i },
  "other-allergy": { caution: /allerg|حساسية/i },
  "sensitive-skin": {
    avoid:
      /irritat(e|ing) |avoid very sensitive|éviter.{0,20}sensibles|تجنّب.{0,20}الحساسة|irritante?s?\b|peaux réactives|تهيّجاً|مهيّجاً|شديدة الحساسية/i,
    caution: /sensiti|reactive|sensible|patch test|test local|حساسية|الحساسة/i,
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
  undiluted: { avoid: /dilu|\bpure\b|مخفف|تخفيف|نقي/i },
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
const SKIN_WARNING = /avoid|éviter|sauf|تجنّب|ليس/i;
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
  /(?<!\bnot )\b(cures?|heals?|treats?)\b(?! yourself)/i,
  /\bmedical(ly)? proven\b|\bclinically\b|\bguarantee/i,
  /\b(completely|perfectly|totally|absolutely|100 ?%) safe\b|\bis safe (for|during|to)\b|\bsafe for (pregnan|child|bab|you)/i,
  /\b(guérit|soigne|traite)\b|\bsans (aucun )?(danger|risque)\b|\bsûre? (pour|pendant)\b/i,
  /(يعالج|يشفي|آمن (للحامل|للأطفال|تماما|أثناء|خلال))/,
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
