import { CONCERNS, type Concern, type FormatId, type Product } from "./catalog";
import { editDistance, fold, isCloseTo } from "./text";

const IGNORED = new Set([
  "oil",
  "oils",
  "huile",
  "de",
  "d",
  "for",
  "the",
  "and",
  "زيت",
  "essential",
]);

function words(product: Product): { name: string[]; other: string[] } {
  const name = fold(Object.values(product.name).join(" ")).split(" ");
  const other = fold(
    [product.latin, product.tagline, ...product.concerns.map((c) => CONCERNS[c].label)].join(" "),
  ).split(" ");
  return { name, other };
}

const NAME_EXACT = 6;
const NAME_PREFIX = 4;
const NAME_TYPO = 3;
const UNFINISHED_TYPO = 2;
const OTHER_MATCH = 1;

/** A word with a mistake that is still being typed: "jojj" on the way to "jojjoba". */
const startsNear = (term: string, word: string) =>
  term.length >= 4 &&
  term.slice(0, 2) === word.slice(0, 2) &&
  [-1, 0, 1].some((extra) => editDistance(term, word.slice(0, term.length + extra), 1) <= 1);

function wordScore(term: string, product: ReturnType<typeof words>): number {
  if (product.name.includes(term)) return NAME_EXACT;
  if (term.length >= 2 && product.name.some((w) => w.startsWith(term))) return NAME_PREFIX;
  if (product.name.some((w) => isCloseTo(term, w))) return NAME_TYPO;
  if (product.name.some((w) => startsNear(term, w))) return UNFINISHED_TYPO;
  if (product.other.some((w) => w === term || (term.length >= 3 && w.startsWith(term))))
    return OTHER_MATCH;
  return 0;
}

/** Typo-tolerant search over names (three languages), Latin names and concerns. */
export function searchProducts<T extends Product>(products: T[], query: string): T[] {
  const terms = fold(query)
    .split(" ")
    .filter((t) => t && !IGNORED.has(t));
  if (terms.length === 0) return products;
  return products
    .map((product) => {
      const indexed = words(product);
      const scores = terms.map((t) => wordScore(t, indexed));
      return { product, score: scores.includes(0) ? 0 : scores.reduce((a, b) => a + b, 0) };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.product);
}

export type Filters = { concerns?: Concern[]; formats?: FormatId[]; kinds?: Product["kind"][] };

export function filterProducts<T extends Product>(products: T[], filters: Filters): T[] {
  const matches = <V>(wanted: V[] | undefined, has: (value: V) => boolean) =>
    !wanted?.length || wanted.some(has);
  return products.filter(
    (p) =>
      matches(filters.concerns, (c) => p.concerns.includes(c)) &&
      matches(filters.formats, (f) => p.formats.includes(f)) &&
      matches(filters.kinds, (k) => p.kind === k),
  );
}
