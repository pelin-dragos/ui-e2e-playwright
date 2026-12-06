# 0005. Known defects are expected-failure tests

**Context.** A suite that finds defects needs a place to keep them. Skipping the test loses the evidence; leaving it red blocks the build.

**Decision.** Each defect has an ID (`UI-DEF-nnn`, prefixed so it never collides with the API project's `DEF-nnn`), an entry in `docs/defects.md`, and one test that asserts the **correct** behaviour. The test is marked as an expected failure (`metaForDefect` adds the `defect` and `fail` annotations). `npm run check:conventions` fails when a defect test is not an expected failure, or when the register and the tests list different defects.

**Consequences.**

- The build stays green while the defect exists; the day it is fixed the test passes, Playwright reports "expected to fail, but passed", and the build fails. That is the signal to move the entry to "Fixed".
- Playwright does not show an expected failure when listing tests, so the convention check reads the annotation rather than the status.
- Cost: a defect test asserts a negative result for a while; the register explains why.
