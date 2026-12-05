import { expect, test } from "../../src/fixtures.ts";
import { meta } from "../../src/meta.ts";

/* A phone-sized window (the width of the "mobile" preset used by browsers' own device tools). */
test.describe("on a phone-sized screen", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test(
    "the menu is behind a toggle button and opens when it is pressed",
    meta("RES-001", "medium", "regression"),
    async ({ page }) => {
      await page.goto("/");
      await expect(page.getByTestId("nav-home")).toBeHidden();

      await page.locator(".navbar-toggler").click();

      await expect(page.getByTestId("nav-home")).toBeVisible();
    },
  );

  test(
    "the home page does not scroll sideways",
    meta("RES-002", "medium", "regression"),
    async ({ page, productGrid }) => {
      await page.goto("/");
      await expect(productGrid.cards.first()).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );

      expect(overflow).toBeLessThanOrEqual(0);
    },
  );

  test(
    "a product can be added to the cart from a phone-sized screen",
    meta("RES-003", "high", "smoke"),
    async ({ page, productDetail, header, product }) => {
      await productDetail.open(product.id);
      await productDetail.add();

      await expect(header.cartQuantity).toHaveText("1");
      await expect(page.getByTestId("add-to-cart")).toBeVisible();
    },
  );
});
