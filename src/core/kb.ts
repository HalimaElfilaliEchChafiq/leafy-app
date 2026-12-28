import type { Language } from "./catalog";

export type SectionKind = "card" | "section" | "faq";
export type KbSection = {
  lang: Language;
  kind: SectionKind;
  slug: string;
  title: string;
  body: string;
};

export type CardField = "plant" | "properties" | "uses" | "skin" | "hair" | "precautions";
export type Card = { slug: string; lang: Language; title: string } & Record<CardField, string[]>;

const FIELD_HEADINGS: Record<string, CardField> = {
  "Plant part": "plant",
  "Main properties": "properties",
  "Recommended uses": "uses",
  "Recommended skin types": "skin",
  "Recommended hair types": "hair",
  Hair: "hair",
  Precautions: "precautions",
  "Partie utilisée": "plant",
  "Propriétés principales": "properties",
  "Usages recommandés": "uses",
  "Types de peau recommandés": "skin",
  "Types de cheveux recommandés": "hair",
  Précautions: "precautions",
  "الجزء المستعمل": "plant",
  الخصائص: "properties",
  الاستعمالات: "uses",
  "أنواع البشرة المناسبة": "skin",
  "أنواع الشعر المناسبة": "hair",
  الاحتياطات: "precautions",
};

export const isPrecautionHeading = (text: string): boolean =>
  FIELD_HEADINGS[text.trim()] === "precautions";

/** Splits a knowledge base file into brand sections (#) and oil cards (##). */
export function parseKbFile(markdown: string, lang: Language): KbSection[] {
  const sections: KbSection[] = [];
  let current: KbSection | null = null;
  for (const line of markdown.replace(/\r/g, "").split("\n")) {
    const heading = /^(#{1,2}) (.+?) \{#([a-z0-9-]+)\}$/.exec(line);
    if (heading) {
      const [, level, title, slug] = heading as unknown as [string, string, string, string];
      current = { lang, kind: level === "##" ? "card" : "section", slug, title, body: "" };
      sections.push(current);
    } else if (current) current.body += `${line}\n`;
  }
  return sections.map((s) => ({ ...s, body: s.body.trim() }));
}

export function parseFaqFile(markdown: string, lang: Language): KbSection[] {
  return markdown
    .replace(/\r/g, "")
    .split(/^## /m)
    .slice(1)
    .map((block, index) => {
      const [heading = "", ...body] = block.split("\n");
      return {
        lang,
        kind: "faq" as const,
        slug: `faq-${index + 1}`,
        title: heading.replace(/^[\d٠-٩]+\.\s*/, "").trim(),
        body: body.join("\n").trim(),
      };
    });
}

export function parseCard(section: KbSection): Card {
  const card: Card = {
    slug: section.slug,
    lang: section.lang,
    title: section.title,
    plant: [],
    properties: [],
    uses: [],
    skin: [],
    hair: [],
    precautions: [],
  };
  let field: CardField | null = null;
  for (const line of section.body.split("\n")) {
    const heading = /^### (.+)$/.exec(line);
    if (heading) {
      field = FIELD_HEADINGS[heading[1]!.trim()] ?? null;
      continue;
    }
    const bullet = /^(\s*)- (.+)$/.exec(line);
    if (!field || !bullet) continue;
    const text = bullet[2]!.trim();
    const list = card[field];
    const parent = list.at(-1);
    // Nested bullets complete their parent: "In blends for:" + "Dull hair".
    if (bullet[1] && parent) {
      list[list.length - 1] = parent.endsWith(":") ? `${parent} ${text}` : `${parent}; ${text}`;
    } else list.push(text);
  }
  return card;
}

export type KbChunk = {
  part: "profile" | "precautions" | "body";
  heading: string;
  content: string;
};

/** Cards become two chunks so that a precaution can be cited on its own. */
export function chunkSection(section: KbSection): KbChunk[] {
  if (section.kind !== "card") {
    return [{ part: "body", heading: section.title, content: `${section.title}\n${section.body}` }];
  }
  const marker = /^### (Precautions|Précautions|الاحتياطات)$/m.exec(section.body);
  const profile = marker ? section.body.slice(0, marker.index) : section.body;
  const chunks: KbChunk[] = [
    { part: "profile", heading: section.title, content: `${section.title}\n${profile.trim()}` },
  ];
  if (marker) {
    chunks.push({
      part: "precautions",
      heading: `${section.title} · ${marker[1]}`,
      content: `${section.title} · ${marker[1]}\n${section.body.slice(marker.index + marker[0].length).trim()}`,
    });
  }
  return chunks;
}

/** What would keep the safety check from reading a card. Checked before an edit is saved. */
export function cardProblems(body: string): string[] {
  const problems: string[] = [];
  let field: CardField | null | undefined;
  let precautions = 0;
  for (const line of body.split("\n")) {
    const heading = /^#+\s*(.*)$/.exec(line);
    if (heading) {
      field = line.startsWith("### ") ? FIELD_HEADINGS[heading[1]!.trim()] : undefined;
      if (!field) problems.push(`The heading "${line.trim()}" is not one that the advisor reads.`);
      continue;
    }
    if (field !== "precautions" || !line.trim()) continue;
    if (/^\s*- \S/.test(line)) precautions += 1;
    else problems.push(`Start each precaution with a dash: "${line.trim()}".`);
  }
  if (precautions === 0)
    problems.push("Keep the precautions heading, with at least one line that starts with a dash.");
  return problems;
}
