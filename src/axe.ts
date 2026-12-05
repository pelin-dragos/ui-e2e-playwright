import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

/* WCAG 2.0 and 2.1, levels A and AA: the standard most accessibility requirements point to.
   Automatic checks find only part of the problems (they cannot judge whether a label makes
   sense, or whether the page works with a keyboard), so a clean result is not a conformance claim. */
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

/** The IDs of the rules the page violates. */
export async function violatedRules(page: Page): Promise<string[]> {
  const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  return result.violations.map((violation) => violation.id);
}
