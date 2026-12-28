/** Mobile Lighthouse scores of the production build. The median of three runs is reported. */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import * as chromeLauncher from "chrome-launcher";
import lighthouse from "lighthouse";

const BASE = process.env.LIGHTHOUSE_URL ?? "http://localhost:3400";
const PAGES = { home: "/", product: "/oils/argan", shop: "/shop", advisor: "/advisor" };
const CATEGORIES = ["performance", "accessibility", "best-practices", "seo"] as const;
const RUNS = 3;
const MINIMUM = Number(process.env.LIGHTHOUSE_MIN ?? 95);
const OUT = "reports";
const median = (values: number[]) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)]!;

const chrome = await chromeLauncher.launch({
  chromePath: chromium.executablePath(),
  chromeFlags: ["--headless=new", "--no-sandbox"],
});
const report: Record<string, Record<string, number>> = {};
for (const [name, path] of Object.entries(PAGES)) {
  const runs: Record<string, number>[] = [];
  for (let i = 0; i < RUNS; i++) {
    const result = await lighthouse(BASE + path, {
      port: chrome.port,
      output: "json",
      onlyCategories: [...CATEGORIES],
    });
    const { categories, audits } = result!.lhr;
    runs.push({
      ...Object.fromEntries(
        CATEGORIES.map((c) => [c, Math.round((categories[c]?.score ?? 0) * 100)]),
      ),
      lcpMs: Math.round(audits["largest-contentful-paint"]?.numericValue ?? 0),
      tbtMs: Math.round(audits["total-blocking-time"]?.numericValue ?? 0),
      cls: Number((audits["cumulative-layout-shift"]?.numericValue ?? 0).toFixed(3)),
      transferKb: Math.round((audits["total-byte-weight"]?.numericValue ?? 0) / 1024),
    });
    if (i === 0) {
      const failing = Object.values(audits).filter(
        (a) => a.score !== null && a.score < 0.9 && a.scoreDisplayMode !== "informative",
      );
      console.info(
        name,
        "to improve:",
        failing.map((a) => `${a.id} (${a.displayValue ?? a.score})`).join(", ") || "nothing",
      );
    }
  }
  report[name] = Object.fromEntries(
    Object.keys(runs[0]!).map((key) => [key, median(runs.map((r) => r[key]!))]),
  );
}
chrome.kill();
console.info(report);
mkdirSync(OUT, { recursive: true });
writeFileSync(
  `${OUT}/lighthouse.json`,
  JSON.stringify({ date: new Date().toISOString(), base: BASE, runs: RUNS, report }, null, 1),
);
const low = Object.entries(report).flatMap(([page, scores]) =>
  CATEGORIES.filter((c) => scores[c]! < MINIMUM).map((c) => `${page} ${c}: ${scores[c]}`),
);
if (low.length > 0) {
  console.error(`Below ${MINIMUM}: ${low.join(", ")}`);
  process.exit(1);
}
