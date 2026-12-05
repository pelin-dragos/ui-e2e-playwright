/* Visual regression: a page is compared with a stored picture of it.

   The pictures (baselines) are made only inside the official Playwright container image, because
   fonts and anti-aliasing differ between operating systems and a baseline made on a laptop fails
   everywhere else. Run `npm run test:visual` to compare and `npm run test:visual:update` to
   replace the baselines, then look at the changed pictures before committing them. These tests
   are not part of `npm test`. */

import { expect, test } from "../../src/fixtures.ts";
import { meta } from "../../src/meta.ts";

const PAGES = [
  { id: "VIS-001", path: "/auth/login", name: "sign-in", ready: "login-submit" },
  { id: "VIS-002", path: "/auth/register", name: "registration", ready: "register-submit" },
  { id: "VIS-003", path: "/contact", name: "contact", ready: "contact-submit" },
  { id: "VIS-004", path: "/privacy", name: "privacy", ready: "nav-home" },
] as const;

test.describe("visual regression", () => {
  for (const { id, path, name, ready } of PAGES) {
    test(`the ${name} page looks as before`, meta(id, "low", "regression"), async ({ page }) => {
      await page.goto(path);
      await expect(page.getByTestId(ready).first()).toBeVisible();

      await expect(page).toHaveScreenshot(`${name}.png`, {
        fullPage: true,
        animations: "disabled",
      });
    });
  }
});
