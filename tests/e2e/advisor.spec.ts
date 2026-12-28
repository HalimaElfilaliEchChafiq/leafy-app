import { expect, test, type Page } from "@playwright/test";

async function ask(page: Page, question: string) {
  await page.getByRole("textbox").fill(question);
  await page.getByRole("button", { name: "Send" }).click();
}

test("says no to tea tree during pregnancy and quotes the guide", async ({ page }) => {
  await page.goto("/advisor");
  await ask(page, "I'm pregnant and I have dandruff. Can I use tea tree oil?");
  const answer = page.getByTestId("answer").last();
  await expect(answer).toContainText("No, please do not use tea tree oil");
  await expect(answer.getByRole("blockquote").first()).toContainText(/pregnan/i);
  await expect(answer).toContainText("doctor, midwife or pharmacist");
  await expect(
    answer.getByRole("article").filter({ has: page.getByRole("heading", { name: /tea tree/i }) }),
  ).toHaveCount(0);

  await ask(page, "Do you have lavender oil?");
  await expect(page.getByTestId("answer").last()).toContainText("We do not sell lavender oil");
});

test("answers in Arabic, from right to left", async ({ page }) => {
  await page.goto("/advisor");
  await ask(page, "أنا حامل، هل يمكنني استعمال زيت شجرة الشاي؟");
  const answer = page.getByTestId("answer").last();
  await expect(answer).toHaveAttribute("dir", "rtl");
  await expect(answer).toHaveAttribute("lang", "ar");
  await expect(answer.getByRole("blockquote").first()).toBeVisible();
});

test("refuses a malformed request", async ({ request }) => {
  expect((await request.post("/api/advisor", { data: { text: "" } })).status()).toBe(400);
  expect((await request.post("/api/advisor", { data: "x" })).status()).toBe(400);
  expect((await request.post("/api/advisor", { data: { text: "a".repeat(500) } })).status()).toBe(
    400,
  );
});
