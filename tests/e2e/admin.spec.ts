import { expect, test, type Page } from "@playwright/test";

/** These tests change the shared store, one after the other. */
test.describe.configure({ mode: "serial" });

async function signIn(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Password").fill("leafy-demo");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Orders" })).toBeVisible();
}

async function answerTo(page: Page, question: string) {
  await page.goto("/advisor");
  await page.getByRole("textbox").fill(question);
  await page.getByRole("button", { name: "Send" }).click();
  const answer = page.getByTestId("answer").last();
  await expect(answer).toBeVisible();
  return answer;
}

test("is closed without a session", async ({ page, request }) => {
  for (const path of [
    "/admin",
    "/admin/orders",
    "/admin/products",
    "/admin/guide",
    "/admin/guide/1",
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin\/login$/);
  }
  const forged = await request.get("/admin/orders", {
    headers: { cookie: "leafy-admin=9999999999999.abc" },
    maxRedirects: 0,
  });
  expect(await forged.text()).not.toContain("L-10");
  await page.getByLabel("Password").fill("wrong");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("This password is not correct.")).toBeVisible();
});

test("moves an order one step at a time", async ({ page }) => {
  await signIn(page);
  await page.getByRole("searchbox").fill("Yassine");
  await page.getByRole("button", { name: "L-1024" }).click();
  await expect(page.getByRole("button", { name: "Mark as shipped" })).toHaveCount(0);
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByRole("row", { name: /L-1024/ }).first()).toContainText("confirmed");
});

test("a new price reaches the store and the advisor", async ({ page }) => {
  const question = "How much is castor oil?";
  await expect(await answerTo(page, question)).toContainText("MAD");
  await signIn(page);
  await page.goto("/admin/products");
  const price = page.getByLabel("Price of Castor oil, 30 ml bottle");
  // Another value than the last run left, so that there is something to save.
  const next = (await price.inputValue()) === "64" ? "66" : "64";
  await price.fill("0");
  await page.getByRole("button", { name: "Save Castor oil, 30 ml bottle" }).click();
  expect(await price.evaluate((el: HTMLInputElement) => el.validity.rangeUnderflow)).toBe(true);
  await price.fill(next);
  await page.getByRole("button", { name: "Save Castor oil, 30 ml bottle" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.goto("/oils/castor");
  await expect(page.getByTestId("price")).toHaveText(`${next} MAD`);
  await expect(await answerTo(page, question)).toContainText(`${next} MAD`);
});

test("a new precaution is quoted in the next answer", async ({ page }) => {
  const question = "I'm pregnant, can I use neem oil?";
  const added = "Test rule: not for pregnant women before a talk with their midwife.";
  await expect(await answerTo(page, question)).not.toContainText(added);
  await signIn(page);
  await page.goto("/admin/guide");
  await page.getByRole("searchbox").fill("neem");
  await page.getByRole("link", { name: "Neem oil" }).click();
  const text = page.getByRole("textbox", { name: "Text" });
  const original = (await text.inputValue()).replace(`\n- ${added}`, "");
  const save = async (body: string) => {
    await text.fill(body);
    await page.getByRole("button", { name: "Save the text" }).click();
    await expect(page.getByText(/The advisor uses the new text now/)).toBeVisible();
  };
  const editor = page.url();
  await save(`${original}\n- ${added}`);
  await expect(await answerTo(page, question)).toContainText(added);
  // The next run starts from the original guide.
  await page.goto(editor);
  await save(original);
  await expect(await answerTo(page, question)).not.toContainText(added);
});
