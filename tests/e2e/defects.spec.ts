/* Known defects of the application, one test each. Every test states the correct behaviour and
   is an expected failure (see `metaForDefect`): it fails today because of the defect, and the day
   the defect is fixed the test starts failing the build, which tells us to move it to the "fixed"
   section of docs/defects.md and turn it into a normal test. The register is docs/defects.md. */

import { expect, test } from "../../src/fixtures.ts";
import { metaForDefect } from "../../src/meta.ts";

// These assertions are expected to fail, so there is no point waiting long for them to hold.
const SHORT = { timeout: 2_000 };

test.describe("known defects", () => {
  test(
    "the language switcher is not hidden from assistive technology while it can be focused",
    metaForDefect("DEF-001", "medium", "UI-DEF-001", "regression"),
    async ({ page }) => {
      await page.goto("/");
      await expect(page.getByTestId("language-select")).not.toHaveAttribute(
        "aria-hidden",
        "true",
        SHORT,
      );
    },
  );

  test(
    "the show-password button has an accessible name",
    metaForDefect("DEF-002", "medium", "UI-DEF-002", "regression"),
    async ({ page }) => {
      await page.goto("/auth/login");
      await expect(page.locator("button.btn-outline-secondary")).toHaveAccessibleName(/\S/, SHORT);
    },
  );

  test(
    "product images on a category page have a text alternative",
    metaForDefect("DEF-003", "medium", "UI-DEF-003", "regression"),
    async ({ page, productGrid }) => {
      await page.goto("/category/hand-tools");
      await expect(productGrid.cards.first()).toBeVisible();
      await expect(productGrid.cards.first().locator("img")).toHaveAttribute("alt", /\S/, SHORT);
    },
  );

  test(
    "the sort list on a category page has an accessible name",
    metaForDefect("DEF-004", "medium", "UI-DEF-004", "regression"),
    async ({ page, catalogue }) => {
      await page.goto("/category/hand-tools");
      await expect(catalogue.sort).toHaveAccessibleName(/\S/, SHORT);
    },
  );

  test(
    "a list is not placed directly inside another list",
    metaForDefect("DEF-005", "low", "UI-DEF-005", "regression"),
    async ({ page }) => {
      await page.goto("/auth/register");
      await expect(page.locator("ul > ul")).toHaveCount(0, SHORT);
    },
  );
});
