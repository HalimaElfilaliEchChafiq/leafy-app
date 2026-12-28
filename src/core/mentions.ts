import type { Product } from "./catalog";
import { allowedTypos, editDistance, fold, isCloseTo } from "./text";

/** Other names customers use. Folded text: no accents, unified Arabic letters. */
const ALIASES: Record<string, string[]> = {
  "sweet-almond": ["almond oil", "huile d amande", "huile amande", "زيت اللوز", "زيت لوز"],
  coconut: ["coco", "الكوكو", "كوكو", "جوز هند"],
  argan: ["argane", "arganier", "اركان", "ارغان", "الارغان", "ارقان", "الارقان"],
  frankincense: ["luban", "loban", "oliban", "encens", "olibanum", "اللبان", "لبان"],
  "prickly-pear-seed": [
    "prickly pear",
    "figue de barbarie",
    "cactus",
    "opuntia",
    "التين الشوكي",
    "الهنديه",
    "الصبار الهندي",
  ],
  castor: ["castor", "خروع"],
  "black-seed": [
    "nigella",
    "black cumin",
    "cumin noir",
    "blackseed",
    "sanouj",
    "الحبه السوداء",
    "حبه البركه",
    "السانوج",
  ],
  flaxseed: ["linseed", "flax", "huile de lin", "graines de lin", "كتان", "زريعه الكتان"],
  "tea-tree": [
    "teatree",
    "tee tree",
    "tea trea",
    "melaleuca",
    "arbre a the",
    "شجره الشاي",
    "شجر الشاي",
    "تي تري",
  ],
  peppermint: ["mint", "menthe", "نعناع"],
  sesame: ["الجنجلان", "جلجلان", "زنجلان", "jeljlan"],
  sage: ["salmiya", "sauge", "المريميه", "مريميه", "سالميه"],
  sunflower: ["دوار الشمس", "عباد الشمس"],
  "pumpkin-seed": ["pumpkin", "courge", "يقطين", "القرع"],
  rosemary: ["azir", "اكليل الجبل", "ازير", "روزماري"],
  chamomile: ["camomile", "بابونج"],
  "lemon-verbena": ["verbena", "louiza", "verveine", "لويزه"],
  algae: ["seaweed", "algue", "طحالب"],
  "apricot-kernel": ["apricot", "abricot", "المشمش", "مشمش"],
  grapeseed: ["grape seed", "raisin", "بذور العنب"],
  "shea-butter": ["shea", "karite", "الشيا", "شيا", "الكاريتي", "كاريتي"],
  fenugreek: ["halba", "helba", "حلبه"],
  clove: ["cloves", "girofle", "قرنفل"],
  "tiger-nut": ["tigernut", "souchet", "cyperus", "tara", "سعد"],
  thyme: ["thym", "zaatar", "زعتر"],
  rose: ["الورد", "ورد"],
};

/** Too common as ordinary words to count without "oil" next to them. */
const NEEDS_OIL_WORD = new Set(["sage", "lin", "coco", "rose", "ورد", "سعد", "noyau"]);
const OIL_WORD = /\b(oils?|huiles?|beurre|butter|blends?|melanges?)\b|خليط|زيت|زيوت|زبده/;

type Name = { id: string; words: string[]; bare: boolean; weight: number };

/** Words that carry no meaning in a name: "almond oil" is less specific than "bitter almond". */
const FILLER = new Set(["oil", "huile", "زيت", "d", "de", "a", "la"]);

function buildNames(products: Pick<Product, "id" | "name">[]): Name[] {
  return products
    .flatMap(({ id, name }) => {
      const official = Object.values(name).map((n) => fold(n.replace(/\(.*?\)/g, " ")));
      return [...new Set([...official, ...(ALIASES[id] ?? [])])].map((n) => ({
        id,
        words: n.split(" "),
        bare: !NEEDS_OIL_WORD.has(n),
        weight: n.split(" ").filter((w) => !FILLER.has(w)).length,
      }));
    })
    .sort((a, b) => b.weight - a.weight || b.words.length - a.words.length);
}

/** Arabic glues "with", "for" and "and" to the next word: بالنعناع, للخروع. */
function stripArabicPrefix(token: string): string {
  return token.replace(/^(?:و|ف)?(?:بال|لل|كال|ال)(?=\p{Script=Arabic}{3,})/u, "");
}

function sameWord(token: string, word: string): boolean {
  if (token === word) return true;
  const a = stripArabicPrefix(token);
  const b = stripArabicPrefix(word);
  if (a === b || a === `${b}s`) return true;
  // The first letter must match: "clove" and "glove" are different words.
  if (a[0] !== b[0]) return false;
  const max = allowedTypos(Math.min(a.length, b.length));
  return max > 0 && editDistance(a, b, max) <= max;
}

/** A typo in a short word shows only in the whole name: "tea tre" is "tea tree". */
function sameName(tokens: string[], words: string[]): boolean {
  if (tokens.every((token, i) => sameWord(token, words[i]!))) return true;
  // "huile de la" is not a typing mistake for "huile de lin": small words must match exactly.
  const [said, name] = [[] as string[], [] as string[]];
  for (const [i, word] of words.entries()) {
    const token = tokens[i]!;
    if (token[0] !== word[0]) return false;
    if (FILLER.has(word) || FILLER.has(token)) {
      if (token !== word) return false;
    } else {
      said.push(token);
      name.push(word);
    }
  }
  return name.length > 1 && isCloseTo(said.join(""), name.join(""));
}

export function createMentionFinder(products: Pick<Product, "id" | "name">[]) {
  const names = buildNames(products);
  return function findProducts(message: string): string[] {
    const text = fold(message);
    const tokens = text.split(" ");
    const hasOilWord = OIL_WORD.test(text);
    const used = new Array<boolean>(tokens.length).fill(false);
    const found: { id: string; at: number }[] = [];
    // Longest names first, so "bitter almond" is not also read as "almond".
    for (const { id, words, bare } of names) {
      if (!bare && !hasOilWord) continue;
      for (let i = 0; i + words.length <= tokens.length; i++) {
        const free = words.every((_, k) => !used[i + k]);
        if (!free || !sameName(tokens.slice(i, i + words.length), words)) continue;
        words.forEach((_, k) => (used[i + k] = true));
        if (!found.some((f) => f.id === id)) found.push({ id, at: i });
      }
    }
    return found.sort((a, b) => a.at - b.at).map((f) => f.id);
  };
}

/** Oils that customers ask for and that a careless model likes to invent. */
const OUTSIDE_OILS: [string, RegExp][] = [
  ["lavender", /\b(lavend[ae]r|lavande)\b|خزام[يه]|لافندر/],
  ["olive", /\bolives?\b|زيت (ال)?زيتون/],
  ["avocado", /\b(avocados?|avocat)\b|افوكادو/],
  ["rosehip", /\b(rose ?hips?|rosa mosqueta|rose musquee|eglantier)\b|ثمر الورد/],
  ["marula", /\bmarula\b|مارولا/],
  ["ylang-ylang", /\bylang\b/],
  ["eucalyptus", /\beucalyptus\b|كاليتوس|اوكالبتوس|الكافور/],
  ["lemon", /\b(lemon|citron)\b(?! verbena)|زيت (ال)?(ليمون|حامض)/],
  ["orange", /\borange\b|البرتقال/],
  ["bergamot", /\bbergamot(e)?\b|برغموت/],
  ["geranium", /\bgeranium\b|عطرشيه|الجيرانيوم/],
  ["patchouli", /\bpatchouli\b/],
  ["sandalwood", /\b(sandalwood|santal)\b|الصندل/],
  ["hemp", /\b(hemp|chanvre|cbd|cannabis)\b|القنب/],
  ["macadamia", /\bmacadamia\b|مكاداميا/],
  ["moringa", /\bmoringa\b|مورينغا/],
  ["baobab", /\bbaobab\b/],
  ["garlic", /\b(garlic|ail)\b|زيت (ال)?ثوم/],
  ["onion", /\b(onion|oignon)\b|البصل/],
  ["ginger", /\b(ginger|gingembre)\b|الزنجبيل|سكنجبير/],
  ["cinnamon", /\b(cinnamon|cannelle)\b|القرفه/],
  ["walnut", /\b(walnut|noix) oil\b|\bhuile de noix\b(?! de coco)|زيت (ال)?جوز(?! (ال)?هند)/],
  ["hazelnut", /\b(hazelnut|noisette) oil\b|\bhuile de noisette\b|زيت (ال)?بندق/],
  ["borage", /\b(borage|bourrache)\b/],
  ["evening primrose", /\b(primrose|onagre)\b/],
  ["jasmine", /\bjasmine?\b|الياسمين/],
  ["neroli", /\bneroli\b|زهر البرتقال/],
  ["myrtle", /\b(myrtle|myrte)\b|الريحان/],
  ["cedarwood", /\b(cedar(wood)?|cedre)\b|الارز/],
  ["amla", /\bamla\b|الاملج/],
  ["monoi", /\bmonoi\b/],
  ["fish", /\b(fish|cod liver) oil\b|زيت السمك/],
  ["wheat germ", /\b(wheat germ|germe de ble)\b|جنين القمح/],
  ["snail", /\b(snail|escargot)\b|الحلزون/],
  ["oregano", /\borigan|\boregano\b/],
  ["citronella", /\bcitronelle?a?\b/],
  ["black pepper", /\b(black pepper|poivre noir)\b/],
  ["babassu", /\bbabassu\b/],
];

const NOT_A_PLANT = new Set(
  (
    "the my your this that an a any some which what best good hair skin face body beard nail nails massage essential vegetable natural pure organic pressed cold infused carrier base dry oily curly dull damaged sensitive mature light rich strong scented leafy your of these those other more new one two much many oil oils and or with for is do have use using need want right first press baby custom blended " +
    "each every several various different certain multiple four three five another only same such like than about also cosmetic gentle gentler lighter softer heavier stronger safer suitable " +
    "active macerated shampoo excess scalp cleansing choose pick mix recommend suggest apply precious favourite favorite specific quality available following first-cold-pressed " +
    "nourishing moisturizing moisturising soothing calming relaxing refreshing cooling warming cleaning growth lightweight cheaper cheapest everyday daily simple popular famous local moroccan leafy organic fresh cold hot warm smooth thick thin finest favourite perfect right wrong same small large full empty single whole real fake premium luxury artisanal handmade scented unscented perfumed odourless greasy sticky silky nice great wonderful lovely excellent " +
    "gamme marque boutique maison collection selection fabrication production catalogue liste meme semaine part place fois region cooperative " +
    "visage corps cheveux barbe ongles peau seche grasse mature vegetale vegetales essentielle essentielles naturelle pure bio douce legere la le les une un votre vos quelle quel cette mon ma massage bain base coco lin " +
    "للشعر للبشره للوجه للجسم نباتي نباتيه عطري عطريه طبيعي طبيعيه واحد معين مناسب جيد خفيف اخر افضل للحيه للاظافر الشعر البشره المساج التدليك هو الذي لي من في مع او"
  ).split(" "),
);

export function findOutsideOils(message: string, knownWords: Set<string>): string[] {
  const text = fold(message);
  const listed = OUTSIDE_OILS.filter(([, pattern]) => pattern.test(text)).map(([name]) => name);
  if (listed.length > 0) return listed;
  // Unlisted names: "do you sell xyz oil", "huile de xyz", "زيت xyz".
  const guesses = [
    /\b([a-z]{4,}) oils?\b/.exec(text)?.[1],
    /\bhuile (?:essentielle )?(?:de la |de l |des |du |de |d )([a-z]{4,})\b/.exec(text)?.[1],
    // Any word may follow "oil" in Arabic, so only a question about buying counts.
    /(?:عندكم|لديكم|عندك|تبيعون|تبيع|كاين|كتبيعو|يوجد) (?:شي )?زيت (\p{Script=Arabic}{4,})/u.exec(
      text,
    )?.[1],
  ].filter((w): w is string => Boolean(w));
  return guesses.filter(
    // In Arabic a leading lam means "for": "an oil for massage".
    (w) =>
      !NOT_A_PLANT.has(w) &&
      !w.startsWith("ل") &&
      ![...knownWords].some((known) => sameWord(w, known)),
  );
}

/** Words around a plant name, never the name itself. */
const isGeneralWord = (word: string) =>
  NOT_A_PLANT.has(word) || FILLER.has(word) || word.length < 3;

/**
 * Sorts the oil names that the model read in a message. A name that is not in the message
 * was made up and is ignored.
 */
export function sortReadOils(
  names: string[],
  message: string,
  findProducts: (text: string) => string[],
): { sold: string[]; missing: string[] } {
  const text = fold(message);
  const sold: string[] = [];
  const missing: string[] = [];
  for (const name of names) {
    const folded = fold(name);
    if (!folded || !text.includes(folded)) continue;
    const ids = findProducts(`${folded} oil`);
    sold.push(...ids);
    const plant = folded.split(" ").filter((w) => !OIL_WORD.test(w) && !isGeneralWord(w));
    if (ids.length === 0 && plant.length > 0) missing.push(plant.join(" "));
  }
  return { sold: [...new Set(sold)], missing: [...new Set(missing)] };
}

const PRICE_QUESTION =
  /\b(prices?|prix|tarifs?|combien|coutent?|costs?|how much (is|are|for))\b|سعر|اسعار|ثمن|بكم|شحال|تكلف/;

export function asksPrice(message: string): boolean {
  return PRICE_QUESTION.test(fold(message));
}

export function knownNameWords(products: Pick<Product, "id" | "name">[]): Set<string> {
  return new Set(buildNames(products).flatMap((n) => n.words));
}
