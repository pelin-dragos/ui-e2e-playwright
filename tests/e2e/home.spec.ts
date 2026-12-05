import { expect, test } from "../../src/fixtures.ts";
import { meta } from "../../src/meta.ts";

// A visitor who opens the shop sees products with a name and a price. It proves the whole chain
// is up: the UI is served, it reaches the API, and the API has data. If any of the three is
// missing, this is the test that says so.
test(
  "the home page lists products with a name and a price",
  meta("HOM-001", "high", "smoke"),
  async ({ page, productGrid }) => {
    await page.goto("/");

    await expect(productGrid.cards.first()).toBeVisible();
    await expect(productGrid.names()).not.toBeEmpty();
    await expect(productGrid.price()).toContainText("$");
  },
);
