const ARABIC_VARIANTS: [RegExp, string][] = [
  [/[\u064B-\u0652\u0670\u0640]/g, ""],
  [/[أإآٱ]/g, "ا"],
  [/ى/g, "ي"],
  [/ة/g, "ه"],
  [/ؤ/g, "و"],
  [/ئ/g, "ي"],
];

/** Lower case, no accents, unified Arabic letters, single spaces. */
export function fold(text: string): string {
  // Composed first: some keyboards send an Arabic letter and its sign as two characters.
  let out = text.normalize("NFC").toLowerCase().replace(/[’‘`]/g, "'");
  for (const [pattern, replacement] of ARABIC_VARIANTS) out = out.replace(pattern, replacement);
  return out
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u064b-\u0655]/g, "")
    .normalize("NFC")
    .replace(/œ/g, "oe")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Edit distance where swapping two neighbouring letters counts as one edit. */
export function editDistance(a: string, b: string, max = Infinity): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let beforePrevious: number[] = [];
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(previous[j]! + 1, current[j - 1]! + 1, previous[j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        best = Math.min(best, beforePrevious[j - 2]! + 1);
      current.push(best);
    }
    if (Math.min(...current) > max) return max + 1;
    beforePrevious = previous;
    previous = current;
  }
  return previous[b.length]!;
}

/** Typos tolerated for a word of this length. Short words must match exactly. */
export function allowedTypos(length: number): number {
  if (length < 5) return 0;
  return length < 9 ? 1 : 2;
}

export function isCloseTo(word: string, target: string): boolean {
  const max = allowedTypos(Math.min(word.length, target.length));
  return editDistance(word, target, max) <= max;
}

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
export function latinDigits(text: string): string {
  return text.replace(/[٠-٩]/g, (digit) => String(ARABIC_DIGITS.indexOf(digit)));
}

/** Folded words that say nothing about the subject. Every card contains "oil". */
export const FILLER_WORDS = new Set(
  (
    "a an the is are am be do does can could i my me you your we it this that of for to in on with and or what which how when good best oil oils want need use have " +
    "un une le la les l d des du de et ou je tu vous mon ma mes votre est sont que quel quelle quelles quels pour avec dans sur bonne bon meilleure huile huiles ai a au aux " +
    "ما هو هي هل من في علي الي عن مع او اي كيف ماذا انا لي التي الذي هذا هذه زيت الزيت زيوت جيد افضل"
  ).split(" "),
);

/** Prices and percentages: the customer's own message is no proof for these. */
export const CLAIMED_NUMBER = /\d+(?:[.,]\d+)?(?=\s*(?:%|٪|mad\b|dhs?\b|dirhams?\b|درهم|دراهم))/gi;
