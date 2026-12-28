import { LANGUAGES, type Catalog } from "@/core/catalog";
import { parseCard } from "@/core/kb";
import type { CardSet } from "@/core/safety";
import { loadCatalogFile, loadKbFiles, loadPolicies } from "@/server/content";

export const catalog: Catalog = loadCatalogFile();
export const policies = loadPolicies();
export const sections = loadKbFiles();
export const cards: Record<string, CardSet> = {};
for (const section of sections.filter((s) => s.kind === "card"))
  (cards[section.slug] ??= {})[section.lang] = parseCard(section);
export const product = (id: string) => catalog.products.find((p) => p.id === id)!;
export { LANGUAGES };
