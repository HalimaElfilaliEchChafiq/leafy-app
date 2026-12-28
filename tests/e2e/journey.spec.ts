import { expect, test } from "@playwright/test";

test("quiz, recommendation, cart, checkout and WhatsApp message", async ({ page }) => {
  await page.goto("/quiz");
  await page.getByRole("button", { name: "Curly hair" }).click();
  await page.getByRole("button", { name: "Dry hair or dry ends" }).click();
  await page.getByRole("button", { name: "Light, absorbed quickly" }).click();
  await page.getByRole("button", { name: "No strong scent" }).click();
  await page.getByRole("button", { name: "None of these, see my oils" }).click();
  await expect(page.getByRole("heading", { name: "Three oils for you" })).toBeVisible();
  const first = page.getByRole("article").first();
  const oil = await first.getByRole("heading").innerText();
  await expect(first.getByRole("link", { name: /^Source/ })).toBeVisible();
  await first.getByRole("button", { name: "Add to cart" }).click();
  await first.getByRole("link", { name: "View the cart" }).click();

  await expect(page.getByRole("heading", { name: oil })).toBeVisible();
  await page.getByRole("link", { name: "Go to checkout" }).click();
  await page.getByLabel("First name").fill("Salma");
  await page.getByLabel("City").fill("Meknès");
  await expect(page.getByText("Delivery to Meknès")).toBeVisible();
  await expect(page.getByText("Free", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Place the order" }).click();

  await expect(page.getByRole("heading", { name: "Thank you, Salma" })).toBeVisible();
  const href = await page.getByRole("link", { name: "Confirm on WhatsApp" }).getAttribute("href");
  const link = new URL(href!);
  expect(link.origin + link.pathname).toBe("https://wa.me/");
  const message = link.searchParams.get("text")!;
  expect(message).toContain(oil);
  expect(message).toContain("Delivery to Meknès: free");
  await expect(page.getByTestId("whatsapp-message")).toHaveText(message);
  await expect(page.getByText("will not be processed")).toBeVisible();

  await page.goto("/cart");
  await expect(page.getByText("Your cart is empty.")).toBeVisible();
});

test("a product page changes price with the format", async ({ page }) => {
  await page.goto("/oils/argan");
  await expect(page.getByTestId("price")).toHaveText("90 MAD");
  await page.getByRole("radio", { name: "50 ml bottle" }).click();
  await expect(page.getByTestId("price")).toHaveText("145 MAD");
  await expect(page.getByRole("heading", { name: "Precautions" })).toBeVisible();
});

test("the blend builder stops at the limit and explains why", async ({ page }) => {
  await page.goto("/blend?name=Mine&format=classic-50&oils=sweet-almond:20,jojoba:30");
  await expect(page.getByText("The bottle is full")).toBeVisible();
  await page.getByLabel("Add an oil").selectOption("tea-tree");
  const slider = page.getByRole("slider", { name: "Tea Tree essential oil" });
  await slider.focus();
  await slider.press("End");
  await expect(slider).toHaveAttribute("aria-valuenow", "0.5");
  await expect(page.getByText("Stopped at the limit")).toBeVisible();
  await expect(page.getByText(/limited to 1% of a blend: 0.5 ml in 50 ml/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Add this blend to the cart" })).toBeDisabled();
  await page.getByRole("button", { name: /^Set jojoba oil to/ }).click();
  await page.getByRole("button", { name: "Add this blend to the cart" }).click();
  await page.getByRole("link", { name: "View the cart" }).click();
  await expect(page.getByRole("heading", { name: "Blend: Mine" })).toBeVisible();
});

test("search forgives a typing mistake, and filters can be shared", async ({ page }) => {
  await page.goto("/shop?need=beard");
  await expect(page.getByRole("status").filter({ hasText: "of 29 oils" })).toHaveText(
    "1 of 29 oils",
  );
  await page.goto("/shop");
  if (await page.getByRole("button", { name: "Filters" }).isVisible())
    await page.getByRole("button", { name: "Filters" }).click();
  await page.getByRole("checkbox", { name: "Dry hair" }).check();
  await page.getByRole("checkbox", { name: "Curly hair" }).check();
  await expect(page).toHaveURL(/need=dry-hair&need=curly-hair/);
  await page.goto("/shop");
  await page.getByRole("searchbox").fill("jojjoba");
  await expect(page.getByRole("heading", { name: "Jojoba oil" })).toBeVisible();
  await page.getByRole("searchbox").fill("motor");
  await expect(page.getByRole("heading", { name: "No oil matches" })).toBeVisible();
});
