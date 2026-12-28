import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import {
  CatalogSchema,
  LANGUAGES,
  PoliciesSchema,
  type Catalog,
  type Policies,
} from "@/core/catalog";
import { parseFaqFile, parseKbFile, type KbSection } from "@/core/kb";

const read = (path: string) => readFileSync(join(process.cwd(), "content", path), "utf8");

let catalogFile: Catalog | undefined;
export function loadCatalogFile(): Catalog {
  catalogFile ??= CatalogSchema.parse(parse(read("catalog.yaml")));
  return catalogFile;
}

let policiesFile: Policies | undefined;
export function loadPolicies(): Policies {
  policiesFile ??= PoliciesSchema.parse(parse(read("policies.yaml")));
  return policiesFile;
}

export function loadKbFiles(): KbSection[] {
  return LANGUAGES.flatMap((lang) => [
    ...parseKbFile(read(`kb/${lang}.md`), lang),
    ...parseFaqFile(read(`faq/${lang}.md`), lang),
  ]);
}
