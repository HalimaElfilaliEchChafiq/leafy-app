import { existsSync, readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const INDEX = "storybook-static/index.json";
if (!existsSync(INDEX)) throw new Error("Run pnpm storybook:build first");
const { entries } = JSON.parse(readFileSync(INDEX, "utf8")) as {
  entries: Record<string, { id: string; title: string; name: string }>;
};

for (const { id, title, name } of Object.values(entries))
  test(`${title}: ${name}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=a11y.manual:!true`);
    await expect(page.locator("#storybook-root main > *").first()).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).include("#storybook-root").analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(" ")}`)).toEqual([]);
    expect(errors).toEqual([]);
  });
