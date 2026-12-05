import { expect, test } from "@playwright/test";

// The first real test of the suite: a visitor who opens the shop sees products with a name and
// a price. It proves the whole chain is up: the UI is served, it reaches the API, and the API
// has data. If any of the three is missing, this is the test that says so.
test("the home page lists products with a name and a price", async ({ page }) => {
  await page.goto("/");

  const products = page.locator("a[data-test^='product-']").filter({
    has: page.getByTestId("product-name"),
  });

  await expect(products.first()).toBeVisible();
  await expect(products.first().getByTestId("product-name")).not.toBeEmpty();
  await expect(products.first().getByTestId("product-price")).toContainText("$");
});
