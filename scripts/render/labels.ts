/** Draws one label per product and format from the catalogue, as textures for Blender. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import { KIND_LABELS, type FormatId, type Product } from "@/core/catalog";
import { loadCatalogFile } from "@/server/content";

const OUT = process.argv[2] ?? "renders/labels";
const font = (file: string) =>
  `url(data:font/woff2;base64,${readFileSync(`public/fonts/${file}.woff2`).toString("base64")})`;

/** Label size in pixels. The ratio matches the curved label mesh of each bottle. */
const SIZES: Record<FormatId, [number, number]> = {
  "classic-30": [1500, 1200],
  "pipette-30": [1500, 1200],
  "classic-50": [1500, 1230],
  "jar-30": [2000, 720],
  "dropper-10": [1300, 1010],
};
const GREEN = "#012e2f";
const GOLD = "#d4af37";
const IVORY = "#f6f1e4";

/** Oil tint seen through the glass, by product. */
const OIL_TINTS: Record<string, string> = {
  argan: "#d9952b",
  "pumpkin-seed": "#4d5a1e",
  neem: "#7a6420",
  "black-seed": "#6b4413",
  algae: "#6f7f3a",
  castor: "#e6cf86",
  coconut: "#fbf7ec",
  "shea-butter": "#f3e6bd",
};
const DEFAULT_TINT = "#e2b24a";

/** Splits a name over at most two lines, keeping the longer line as short as possible. */
function balance(name: string): string[] {
  const words = name.split(" ");
  const splits = words.map((_, i) =>
    [words.slice(0, i).join(" "), words.slice(i).join(" ")].filter(Boolean),
  );
  const width = (lines: string[]) => Math.max(...lines.map((line) => line.length));
  return splits.reduce((best, lines) => (width(lines) < width(best) ? lines : best));
}

function html(product: Product, format: FormatId, volume: number): string {
  const [w, h] = SIZES[format];
  const essential = product.kind === "essential";
  const [paper, ink, accent] = essential ? [IVORY, GREEN, "#8a6a12"] : [GREEN, IVORY, GOLD];
  const [name = "", note] = product.name.en.replace(/\)$/, "").split(" (");
  const jar = format === "jar-30";
  const lines = jar ? [name] : balance(name);
  const longest = Math.max(...lines.map((line) => line.length));
  const size = Math.min(
    h * (jar ? 0.2 : note && lines.length > 1 ? 0.13 : 0.155),
    (w * 0.44) / (longest * 0.5),
  );
  const kind = product.id === "shea-butter" ? "Butter" : KIND_LABELS[product.kind];
  return `<style>
  @font-face{font-family:B;src:${font("bodoni")};font-weight:400 900}@font-face{font-family:L;src:${font("lato-400")}}@font-face{font-family:L;src:${font("lato-700")};font-weight:700}
  *{margin:0;box-sizing:border-box;font-optical-sizing:none;font-variation-settings:"opsz" 11!important}body{width:${w}px;height:${h}px;background:${paper};color:${ink};font-family:L;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:${h * 0.085}px 0;text-align:center;position:relative}
  body:before{content:"";position:absolute;inset:${h * 0.03}px 0;border-top:4px solid ${accent};border-bottom:4px solid ${accent}}
  .logo{font:600 ${h * (jar ? 0.13 : 0.1)}px B;letter-spacing:.24em;margin-right:-.24em;color:${accent}}
  h1{font:500 ${size}px/1.04 B;white-space:nowrap}.note{font:400 ${h * 0.045}px L;margin-top:.35em}
  i{display:block;font:italic 400 ${h * (jar ? 0.062 : 0.043)}px B;margin-top:.5em;opacity:.9}
  .foot{font:700 ${h * (jar ? 0.058 : 0.036)}px L;letter-spacing:.15em;text-transform:uppercase;line-height:1.75}
  .foot b{color:${accent}}
  </style><div class=logo>LEAFY</div><div><h1>${lines.join("<br>")}</h1>${note && !jar ? `<div class=note>${note}</div>` : ""}<i>${product.latin}</i></div><div class=foot><b>${kind}</b><br>${volume} ml${jar ? " &nbsp; " : "<br>"}Fès, Morocco</div>`;
}

/** The bottle of the blend builder: pale glass and a narrow, empty label that the page writes on. */
const BLEND = {
  id: "blend",
  format: "classic-50",
  label: "blend.classic-50.png",
  tint: "#fffaf0",
  glass: "#f6dfb8",
  arc: 86,
  span: [1.25, 4.95],
} as const;

async function main() {
  const catalog = loadCatalogFile();
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const jobs = [];
  for (const product of catalog.products)
    for (const format of product.formats) {
      const [width, height] = SIZES[format];
      await page.setViewportSize({ width, height });
      await page.setContent(html(product, format, catalog.formats[format].volume_ml));
      await page.evaluate(() => document.fonts.ready);
      const file = `${product.id}.${format}.png`;
      await page.screenshot({ path: join(OUT, file) });
      jobs.push({
        id: product.id,
        format,
        label: file,
        tint: OIL_TINTS[product.id] ?? DEFAULT_TINT,
        essential: product.kind === "essential",
      });
    }
  await page.setViewportSize({ width: 900, height: 1150 });
  await page.setContent(
    `<style>body{margin:0;height:100vh;background:${GREEN}}i{position:absolute;inset:3% 0;border:solid ${GOLD};border-width:4px 0}</style><i></i>`,
  );
  await page.screenshot({ path: join(OUT, BLEND.label) });
  writeFileSync(join(OUT, "jobs.json"), JSON.stringify([...jobs, BLEND], null, 1));
  await browser.close();
  console.info(`${jobs.length + 1} labels in ${OUT}`);
}

await main();
