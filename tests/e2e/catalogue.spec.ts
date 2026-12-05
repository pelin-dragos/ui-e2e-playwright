import { expect, test } from "../../src/fixtures.ts";
import { meta } from "../../src/meta.ts";

test.describe("browsing the catalogue", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test(
    "searching for a product name finds that product",
    meta("CAT-001", "high", "smoke"),
    async ({ catalogue, productGrid, product }) => {
      await catalogue.search(product.name);

      await expect(catalogue.searchCaption).toContainText(product.name);
      await expect(
        productGrid.names(productGrid.cards.filter({ hasText: product.name }).first()),
      ).toHaveText(product.name);
    },
  );

  test(
    "searching for something that does not exist says so",
    meta("CAT-002", "medium", "negative"),
    async ({ catalogue, productGrid }) => {
      await catalogue.search("zzz-no-such-tool-zzz");

      await expect(catalogue.noResults).toBeVisible();
      await expect(productGrid.cards).toHaveCount(0);
    },
  );

  test(
    "sorting by price, low to high, puts the cheapest first",
    meta("CAT-003", "medium", "regression"),
    async ({ catalogue, productGrid }) => {
      await catalogue.sortBy("price,asc");

      const prices = await productGrid.cards.getByTestId("product-price").allTextContents();
      const numbers = prices.map((text) => Number(text.replace(/[^0-9.]/g, "")));
      expect(numbers.length).toBeGreaterThan(1);
      expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
    },
  );

  test(
    "opening a product shows the same name and price as the list",
    meta("CAT-004", "high", "regression"),
    async ({ page, productGrid, productDetail }) => {
      const card = productGrid.cards.first();
      const name = await productGrid.names(card).innerText();
      const price = await productGrid.price(card).innerText();

      await card.click();

      await expect(page).toHaveURL(/\/product\//);
      await expect(productDetail.name).toContainText(name.trim());
      await expect(productDetail.unitPrice).toHaveText(price.replace(/[^0-9.]/g, ""));
    },
  );
});
