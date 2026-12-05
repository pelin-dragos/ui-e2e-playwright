/* The accessibility policy: known violations are written down, and only a change fails.

   An automatic scan of an application with existing problems fails on day one and is then
   switched off. So the problems that are already there are listed by page and rule, each with the
   defect that explains it, and the test fails in two cases only:

     - a rule is violated that is not on the list (a new problem), or
     - a rule on the list is no longer violated (it was fixed: remove it, so the list stays true).

   The list holds rule IDs, not counts. A new element that breaks a listed rule is therefore not
   caught; that is the price of a list that does not change whenever the catalogue does. */

export interface KnownViolation {
  /** The axe rule ID, for example `button-name`. */
  readonly rule: string;
  /** The defect in docs/defects.md that explains it. */
  readonly defect: string;
}

/** Known violations by page path. */
export type KnownViolations = Readonly<Record<string, readonly KnownViolation[]>>;

export interface Difference {
  /** Violated now, not on the list. */
  readonly added: string[];
  /** On the list, not violated now. */
  readonly resolved: string[];
}

export function compareWithKnown(
  page: string,
  foundRules: readonly string[],
  known: KnownViolations,
): Difference {
  const listed = (known[page] ?? []).map((entry) => entry.rule);
  const found = new Set(foundRules);
  return {
    added: [...found].filter((rule) => !listed.includes(rule)).sort(),
    resolved: listed.filter((rule) => !found.has(rule)).sort(),
  };
}
