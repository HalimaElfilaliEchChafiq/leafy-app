import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = [
  "/",
  "/shop",
  "/oils/argan",
  "/oils/tea-tree",
  "/blend?oils=argan:20,peppermint:0.5",
  "/quiz",
  "/advisor",
  "/cart",
  "/checkout",
  "/delivery",
  "/guide/en/argan",
  "/guide/ar/tea-tree",
  "/admin/login",
  "/nothing-here",
];

for (const path of PAGES)
  test(`${path} has no accessibility violation, error or sideways scroll`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (
        message.type() === "error" &&
        !(path === "/nothing-here" && message.text().includes("404"))
      )
        errors.push(message.text());
    });
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    ).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });

test("a product page describes its offers to search engines", async ({ page }) => {
  await page.goto("/oils/argan");
  const data = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent())!,
  ) as { offers: { price: number; priceCurrency: string }[] };
  expect(data.offers.map((o) => o.price)).toEqual([90, 100, 145]);
  expect(data.offers[0]!.priceCurrency).toBe("MAD");
});

test("the sitemap lists every oil", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml.match(/\/oils\//g)).toHaveLength(29);
});
