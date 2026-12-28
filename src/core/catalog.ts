import { z } from "./zod";

export const LANGUAGES = ["en", "fr", "ar"] as const;
export type Language = (typeof LANGUAGES)[number];

export const CONCERNS = {
  "dry-hair": { label: "Dry hair", area: "hair" },
  "damaged-hair": { label: "Damaged hair", area: "hair" },
  "curly-hair": { label: "Curly hair", area: "hair" },
  "dull-hair": { label: "Dull hair", area: "hair" },
  "oily-scalp": { label: "Oily scalp", area: "hair" },
  dandruff: { label: "Dandruff", area: "hair" },
  "dry-skin": { label: "Dry skin", area: "skin" },
  "oily-skin": { label: "Oily skin", area: "skin" },
  "sensitive-skin": { label: "Sensitive skin", area: "skin" },
  "mature-skin": { label: "Mature skin", area: "skin" },
  "dull-skin": { label: "Dull skin", area: "skin" },
  massage: { label: "Massage", area: "body" },
  "body-toning": { label: "Body toning", area: "body" },
  beard: { label: "Beard", area: "beard" },
  nails: { label: "Nails", area: "nails" },
} as const;
export type Concern = keyof typeof CONCERNS;
const CONCERN_IDS = Object.keys(CONCERNS) as [Concern, ...Concern[]];

export const FORMAT_IDS = [
  "classic-30",
  "pipette-30",
  "classic-50",
  "jar-30",
  "dropper-10",
] as const;
export type FormatId = (typeof FORMAT_IDS)[number];

const FormatSchema = z.object({
  label: z.string().min(1),
  volume_ml: z.number().positive(),
  packaging: z.number().nonnegative(),
});

const LocalizedSchema = z.object({
  en: z.string().min(1),
  fr: z.string().min(1),
  ar: z.string().min(1),
});

export const ProductSchema = z
  .object({
    id: z.string().regex(/^[a-z]+(-[a-z]+)*$/),
    name: LocalizedSchema,
    latin: z.string().min(1),
    kind: z.enum(["pressed", "infused", "essential"]),
    formats: z.array(z.enum(FORMAT_IDS)).min(1),
    per_ml: z.number().positive(),
    max_blend_percent: z.number().positive().max(100),
    texture: z.enum(["light", "medium", "rich"]),
    scent: z.enum(["none", "soft", "strong"]),
    concerns: z.array(z.enum(CONCERN_IDS)).min(1),
    tagline: z.string().min(1),
    origin: z.string().min(1),
  })
  .refine((p) => (p.kind === "essential") === p.formats.includes("dropper-10"), {
    message: "Essential oils, and only essential oils, are sold in the 10 ml dropper format",
  });
export type Product = z.infer<typeof ProductSchema>;

export const CatalogSchema = z
  .object({
    currency: z.literal("MAD"),
    rounding: z.number().int().positive(),
    blending_fee: z.number().nonnegative(),
    essential_oil_limit_percent: z.number().positive().max(100),
    formats: z.record(z.enum(FORMAT_IDS), FormatSchema),
    products: z.array(ProductSchema).min(1),
  })
  .refine((c) => new Set(c.products.map((p) => p.id)).size === c.products.length, {
    message: "Product ids must be unique",
  });
export type Catalog = z.infer<typeof CatalogSchema>;

export const PoliciesSchema = z.object({
  delivery: z.object({
    free_cities: z.array(z.string()).min(1),
    flat_fee: z.number().nonnegative(),
    free_from: z.number().positive(),
    estimate: z.string(),
  }),
  payment: z.string(),
  returns: z.object({ days: z.number().int().positive(), condition: z.string() }),
  contact: z.object({ instagram: z.string() }),
});
export type Policies = z.infer<typeof PoliciesSchema>;

export const KIND_LABELS: Record<Product["kind"], string> = {
  pressed: "First cold press",
  infused: "Infused oil",
  essential: "Essential oil",
};

/** "Argan" becomes "Argan oil"; butters keep their own name. */
export function displayName(product: Pick<Product, "id" | "name" | "kind">): string {
  if (product.id === "shea-butter") return product.name.en;
  const [head, note] = product.name.en.split(/ (?=\()/);
  const noun = product.kind === "essential" ? "essential oil" : "oil";
  return [head, noun, note].filter(Boolean).join(" ");
}
