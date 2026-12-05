/* The identity of a test, in the form Playwright takes as its second argument:

     test("a customer can sign in", meta("AUTH-001", "high", "smoke"), async ({ page }) => { ... });

   It becomes an annotation for the case ID and the risk (visible in the report) and a tag for
   the kind, so `npx playwright test --grep @smoke` selects by kind. `conventions.ts` checks
   that every test has all of it. */

import type { Kind, Risk } from "./conventions.ts";

export interface TestMeta {
  tag: string[];
  annotation: { type: string; description: string }[];
}

export function meta(caseId: string, risk: Risk, ...kinds: Kind[]): TestMeta {
  return {
    tag: kinds.map((kind) => `@${kind}`),
    annotation: [
      { type: "case", description: caseId },
      { type: "risk", description: risk },
    ],
  };
}

/** The same, for a test that documents a known defect. The test is an expected failure: it
 * asserts the correct behaviour, fails today, and starts failing the build the day the defect
 * is fixed, which is the signal to move it out of the register. The ID is checked by `conventions.ts`. */
export function metaForDefect(
  caseId: string,
  risk: Risk,
  defectId: string,
  ...kinds: Kind[]
): TestMeta {
  const base = meta(caseId, risk, ...kinds);
  return {
    ...base,
    annotation: [
      ...base.annotation,
      { type: "defect", description: defectId },
      // A special annotation type: Playwright treats the test as an expected failure.
      { type: "fail", description: defectId },
    ],
  };
}

/** Puts a flaky test in quarantine: it leaves the main run and runs in its own, whose failures
 * do not stop the build. A tracking ID and a reason are required (`conventions.ts`), and at most
 * `MAX_QUARANTINED` tests may be quarantined. See docs/flaky-test-policy.md. */
export function quarantined(details: TestMeta, issue: string, reason: string): TestMeta {
  return {
    tag: [...details.tag, "@quarantine"],
    annotation: [...details.annotation, { type: "quarantine", description: `${issue}: ${reason}` }],
  };
}
