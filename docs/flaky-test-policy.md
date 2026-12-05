# Flaky-test policy

A test is **flaky** when it gives different results for the same code against the same application. A flaky test is worse than no test: people learn to ignore red builds. This is how we prevent, find and handle them.

## Rules

1. **No retries.** `retries` is 0, and `failOnFlakyTests` is on, so even a retry switched on by hand from the command line cannot turn a flaky test into a green one. A retry turns a real signal into noise.
2. **No sleeps.** A test waits for something the application does: a response (`waitForResponse`), an element (`expect(...).toBeVisible()`), a value. Never for a fixed time. The linter forbids `waitForTimeout` and `networkidle`.
3. **Find the cause before anything else.** Classify the flake:

   | Cause                                      | Example from this project                                                                       | What we do                                                                                                |
   | ------------------------------------------ | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
   | The test shares state                      | A fixed e-mail address would pass once and fail on the second run                               | Unique data per test (`buildRegistration`, the `customer` fixture); the test owns its data                |
   | The test does not wait for the application | Adding to the cart takes two calls; a test that moved on after the first found an empty cart    | Wait for the call that matters (`ProductDetail.add`)                                                      |
   | The environment is overloaded              | With eight workers on one machine the API answered in over a second and a 5-second wait ran out | Fewer workers (four locally, two in CI) and a 10-second expectation wait; measured, see `docs/metrics.md` |
   | The application is unstable                | The address step can overwrite what was typed (candidate in `docs/defects.md`)                  | Document it as a defect with an expected-failure test, not as a flake                                     |

4. **Isolation is the default.** Every test creates the data it needs, through the API, and does not depend on another test's data or order. Anything shared is read-only. No test changes existing records: tests that write (a brand, a message, an order) create their own and, where the API allows, remove them.

## How flaky tests are found

`npm run metrics -- --runs 10 --workers 4` runs the browser tests many times against the same application and lists every test whose result changed between runs. It exits with a failure when the list is not empty. The flakiness rate (tests that changed result divided by all tests) is kept in the README. A scheduled nightly job that does this automatically belongs to the CI/CD stage.

## Quarantine

When a test is flaky and the cause is not yet known, it may be quarantined so the build stays trustworthy while someone investigates:

```ts
test("...", quarantined(meta("CAT-007", "medium", "regression"), "FLAKY-001", "fails about one run in ten when X"), async (...) => {});
```

- The test leaves the main run (`npm test`) and runs in its own project (`npm run test:quarantine`) whose failures are reported but do not stop the build. It is not skipped: it keeps appearing in reports, so it cannot be forgotten.
- A tracking ID (`FLAKY-nnn`) and a reason of at least ten characters are **required**; `npm run check:conventions` fails otherwise.
- The quarantine is **capped at 3 tests** (`MAX_QUARANTINED`). More than that fails the conventions check: a growing quarantine means the policy is failing, not that the tests are.
- A quarantined test is fixed or deleted within two weeks. It is never deleted silently: the tracking issue records why.

Known application defects that behave intermittently are _not_ quarantined; they are documented in `docs/defects.md` with an expected-failure test, because their cause is known.
