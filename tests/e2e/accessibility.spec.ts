import known from "../../a11y/known-violations.json" with { type: "json" };
import { compareWithKnown, type KnownViolations } from "../../src/a11y.ts";
import { violatedRules } from "../../src/axe.ts";
import { expect, test } from "../../src/fixtures.ts";
import { meta } from "../../src/meta.ts";

const knownViolations: KnownViolations = known;

/* One test per key page. Each has its own case ID, so a failure names the page. */
/* The category filter is drawn after the products, from a separate call. Scanning before it exists
   misses the rules it breaks, and the test then reports them as "fixed" (seen in 7 of 80 runs). */
const FILTERS = "category-"; // a prefix: the ids are category-<id>

const PAGES = [
  { id: "ACY-001", path: "/", name: "home", ready: ["product-name", FILTERS] },
  { id: "ACY-002", path: "/auth/login", name: "sign-in", ready: ["login-submit"] },
  { id: "ACY-003", path: "/auth/register", name: "registration", ready: ["register-submit"] },
  { id: "ACY-004", path: "/contact", name: "contact", ready: ["contact-submit"] },
  {
    id: "ACY-005",
    path: "/category/hand-tools",
    name: "category",
    ready: ["product-name", FILTERS],
  },
  { id: "ACY-006", path: "/privacy", name: "privacy", ready: ["nav-home"] },
] as const;

test.describe("accessibility: no change from the known violations", () => {
  for (const { id, path, name, ready } of PAGES) {
    test(
      `the ${name} page has no new accessibility violation`,
      meta(id, "medium", "regression"),
      async ({ page }) => {
        await page.goto(path);
        // Scan only when the page has what it is for: a scan of a half-drawn page finds half the problems.
        for (const mark of ready) {
          await expect(page.locator(`[data-test^="${mark}"]`).first()).toBeVisible();
        }

        const difference = compareWithKnown(path, await violatedRules(page), knownViolations);

        // Two separate expectations, so the report says which kind of change it is.
        expect(difference.added, `new violations on ${path}`).toEqual([]);
        expect(
          difference.resolved,
          `fixed on ${path}: remove from a11y/known-violations.json`,
        ).toEqual([]);
      },
    );
  }
});
