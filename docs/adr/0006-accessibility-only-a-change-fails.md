# 0006. Accessibility: only a change fails

**Context.** An automatic scan of an application that already has problems fails on day one and is then switched off.

**Decision.** The violations already present are listed by page and rule in `a11y/known-violations.json`, each pointing to a defect. The test fails on a new violation, and also on a listed one that disappears, so the list stays true. The scan uses axe with WCAG 2.0 and 2.1, levels A and AA.

**Consequences.**

- The suite is green on a known state and red on any change in either direction; both directions were checked by editing the list.
- The list holds rules, not elements, so a new element that breaks an already-listed rule is not caught.
- A scan must wait for the page to be fully drawn; one test scanned too early and reported listed rules as fixed (7 failures in 80 runs) until it waited for the category filter.
- Automatic checks find only part of the problems; a clean result is not a conformance claim.
