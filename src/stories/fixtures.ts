import type { Product } from "@/core/catalog";
import type { Answer } from "@/server/advisor/pipeline";
import type { ProductSummary } from "@/server/advisor/cards";
import type { StoreProduct, Variant } from "@/server/store";

const base = {
  max_blend_percent: 100,
  texture: "light",
  scent: "none",
  tagline: "A soft everyday oil.",
  origin: "Pressed from kernels.",
} as const;

export const almond: Product = {
  ...base,
  id: "sweet-almond",
  name: { en: "Sweet Almond", fr: "Amande douce", ar: "اللوز الحلو" },
  latin: "Prunus amygdalus dulcis",
  kind: "pressed",
  formats: ["classic-30", "classic-50"],
  per_ml: 1.4,
  concerns: ["dry-skin"],
};
export const jojoba: Product = {
  ...almond,
  id: "jojoba",
  name: { en: "Jojoba", fr: "Jojoba", ar: "الجوجوبا" },
  latin: "Simmondsia chinensis",
  per_ml: 2.4,
};
export const teaTree: Product = {
  ...base,
  id: "tea-tree",
  name: { en: "Tea Tree", fr: "Arbre à thé", ar: "شجرة الشاي" },
  latin: "Melaleuca alternifolia",
  kind: "essential",
  formats: ["dropper-10"],
  per_ml: 5,
  max_blend_percent: 1,
  scent: "strong",
  concerns: ["dandruff"],
};

export const variants: Variant[] = [
  { format: "classic-30", label: "30 ml bottle", volumeMl: 30, price: 55, stock: 24 },
  { format: "classic-50", label: "50 ml bottle", volumeMl: 50, price: 85, stock: 0 },
];
export const almondInStore: StoreProduct = { ...almond, active: true, variants };

export const summary: ProductSummary = {
  id: "sweet-almond",
  name: "Sweet Almond oil",
  kind: "First cold press",
  format: "classic-30",
  formatLabel: "30 ml bottle",
  price: 55,
  inStock: true,
};

const precaution = {
  text: "Not recommended for pregnant or breastfeeding women without medical advice.",
  lang: "en",
  slug: "tea-tree",
} as const;
export const warning: Answer = {
  lang: "en",
  kind: "warning",
  text: "No, please do not use tea tree oil in your situation. Our guide says:",
  precautions: [precaution],
  products: [],
  situations: ["pregnancy"],
  professional: "Please ask a doctor, midwife or pharmacist before you use any oil.",
  sources: [{ slug: "tea-tree", lang: "en", heading: "Tea Tree", part: "precautions" }],
  removed: [{ id: "tea-tree", why: "precaution" }],
  writtenBy: "rules",
  degraded: false,
  timings: {},
};
export const suggestion: Answer = {
  ...warning,
  kind: "answer",
  text: "Sweet almond oil softens dry skin.",
  precautions: [],
  situations: [],
  professional: null,
  products: [
    {
      id: "sweet-almond",
      reason: "Soothes tight and dry skin",
      status: "no-information",
      precautions: [],
    },
  ],
  sources: [{ slug: "sweet-almond", lang: "en", heading: "Sweet almond oil", part: "body" }],
  removed: [],
  writtenBy: "model",
  degraded: false,
};
export const arabic: Answer = {
  ...suggestion,
  lang: "ar",
  text: "زيت اللوز الحلو مناسب للبشرة الجافة.",
  products: [
    { id: "sweet-almond", reason: "يهدئ البشرة الجافة", status: "no-information", precautions: [] },
  ],
  sources: [{ slug: "sweet-almond", lang: "ar", heading: "زيت اللوز الحلو", part: "body" }],
};
