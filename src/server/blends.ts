import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { z } from "zod";
import { BLEND_FORMATS, type BlendFormat, type BlendPart } from "@/core/blend";

const RecipesSchema = z.array(
  z.object({
    name: z.string(),
    note: z.string(),
    format: z.enum(BLEND_FORMATS),
    parts: z.record(z.string(), z.number()),
  }),
);
export type Recipe = { name: string; note: string; format: BlendFormat; parts: BlendPart[] };

let cached: Recipe[] | undefined;
export function loadRecipes(): Recipe[] {
  cached ??= RecipesSchema.parse(
    parse(readFileSync(join(process.cwd(), "content", "blends.yaml"), "utf8")),
  ).map((r) => ({
    ...r,
    parts: Object.entries(r.parts).map(([productId, ml]) => ({ productId, ml })),
  }));
  return cached;
}

/** Link that opens the blend builder with this recipe filled in. */
export function recipeHref(recipe: Recipe): string {
  const query = new URLSearchParams({
    name: recipe.name,
    format: recipe.format,
    oils: recipe.parts.map((p) => `${p.productId}:${p.ml}`).join(","),
  });
  return `/blend?${query}`;
}
