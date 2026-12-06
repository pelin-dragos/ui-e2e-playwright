# Test strategy

The strategy of the browser tests for [Toolshop 2.0](https://github.com/testsmith-io/practice-software-testing), a practice web shop (Angular UI, Laravel API, MariaDB). It is the companion of the [API test project](https://github.com/pelin-dragos/api-test-automation-pytest): that project tests the API in depth, this one tests what only shows in a browser. The list of cases is [test-cases.md](test-cases.md), generated from the tests.

## 1. Goals

1. Give a pull request a trustworthy answer in minutes: the main customer journeys still work in a real browser.
2. Catch what only a browser shows: a flow across pages, a state kept in the interface, an accessibility or layout problem.
3. Keep the suite cheap to trust: no retries, no shared data, no fixed waits, so a red build means something.
4. Record what is wrong with the application as evidence, not opinion: every known defect has a test.

## 2. The layer rule

UI tests are slow and break more easily than API tests, and the API project already covers the API rules (255 cases). So **a UI test earns its place only by a risk that shows only in the browser**: a flow that crosses several pages, a rendering or accessibility problem, a client-side rule, a state kept in the interface. An API rule stays in the API project.

In practice:

- **Data is made through the API.** A customer, a cart, a brand are created by an API call (fast, stable) and the UI is used only for what the test is about. Signing in through the form is tested once (AUTH-001); every other test that needs a signed-in customer places a token the way the application does.
- **No rule is retested through the UI.** Field length limits, price arithmetic beyond one line, discount rules, and what each API status code means are not UI tests. The UI test checks that the interface shows the outcome, not that the rule is right.
- **Each test states its risk** (`high`, `medium`, `low`) and its kind (`@smoke`, `@regression`, `@negative`), so the suite can be run in order of importance.

This is the test pyramid applied: many fast unit tests of the framework, a few hundred API cases elsewhere, and here a small, deliberate set of browser tests.

## 3. Risk analysis

| Area                       | What goes wrong for a user                                                       | Risk            | Where it is tested                   |
| -------------------------- | -------------------------------------------------------------------------------- | --------------- | ------------------------------------ |
| Sign in and out            | Cannot buy, or stays signed in after signing out                                 | high            | AUTH-001..004                        |
| Cart and checkout          | The order is lost, the total is wrong, or the order is refused without a message | high            | CART-001..002, CHK-001..002, RES-003 |
| Catalogue                  | Cannot find or compare products                                                  | medium          | CAT-001..004, HOM-001                |
| Registration               | A new customer cannot join                                                       | high            | ACC-001..002                         |
| Contact                    | A question is lost                                                               | medium          | CON-001..002                         |
| Administration             | An administrator cannot maintain the catalogue, or a customer gets in            | medium and high | ADM-001..002                         |
| Accessibility              | A part of the audience cannot use the page                                       | medium          | ACY-001..006, DEF-001..005           |
| Language and small screens | The menu is unreadable or unreachable                                            | low to medium   | LNG-001..005, RES-001..002           |
| Appearance                 | A change breaks the layout unnoticed                                             | low             | VIS-001..004                         |

## 4. Approach

- **Tool:** Playwright with TypeScript, locating elements by the application's own `data-test` attribute (about 240 values) rather than by CSS.
- **Structure:** small component classes (header, login form, product grid, cart, checkout steps) and fixtures that hand them to tests; see [ADR 0002](adr/0002-components-and-fixtures-instead-of-page-objects.md).
- **Isolation:** every test registers its own customer and removes it afterwards, even when the test fails. A customer who placed an order cannot be deleted through the API (409); the cleanup accepts exactly that answer.
- **Waiting:** for the application, never for time: a response, an element, a value. The linter rejects fixed pauses.
- **Defects:** known defects are expected-failure tests with an ID, listed in [defects.md](defects.md); see [ADR 0005](adr/0005-known-defects-are-expected-failures.md).
- **Accessibility:** axe on six pages; violations the application already has are listed, and only a change fails; see [ADR 0006](adr/0006-accessibility-only-a-change-fails.md).
- **Visual:** four static pages compared with baselines made only in the Playwright container; see [ADR 0004](adr/0004-visual-baselines-only-from-the-container.md).
- **Browsers:** Chromium on every pull request; Chromium, Firefox and WebKit on `main` and nightly.

## 5. Test data and environment

- The application is cloned at run time from the upstream repository at a pinned tag and commit, built, and started with one command (`npm run stack:up`) in its own disposable Compose project. Its code is never copied here ([ADR 0001](adr/0001-serve-the-ui-as-a-static-build.md)).
- The UI is built once and served as static files. The administrator account is the one upstream seeds in its disposable database; its credentials are public in the upstream documentation and are not secrets.
- No test depends on existing records except the catalogue, which is read-only. The test chooses a buyable product from the API instead of assuming one by name.

## 6. Out of scope, and why

| Not covered                                                                                                                                          | Why                                                                                                                                                    |
| ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| API rules and status codes                                                                                                                           | The API project covers them (255 cases)                                                                                                                |
| Other payment methods, guest checkout, password reset by e-mail, profile, favourites, category and brand filters, pagination, most of administration | Candidates for later; each would need to justify itself by a browser-only risk, and the first checkout and cart paths already cover the shared UI code |
| Invoice PDF                                                                                                                                          | A background job this stack does not run                                                                                                               |
| Load and security testing                                                                                                                            | Other projects                                                                                                                                         |
| The chat widget                                                                                                                                      | Not checked what it talks to; it must not send data to an external service during runs                                                                 |
| Social login, two-factor sign-in                                                                                                                     | Need an external identity provider or an authenticator                                                                                                 |
| The deliberately vulnerable upstream variant                                                                                                         | Out of scope; possible later as a check that the suite fails when a known bug is introduced                                                            |

## 7. Entry and exit criteria

**Start a run when** the application answers on both the API and the UI (`npm run stack:up` waits for both).

**A run is good when all of these hold:**

1. No test failed unexpectedly: every red test is a regression or a new finding.
2. No expected failure (a documented defect) turned green without being moved out of the register (strict expected failure guarantees this).
3. Lint, types, formatting and the unit tests pass, with at least 95% coverage of the framework helpers.
4. `npm run check:conventions` passes: every test has a case ID, a risk and a kind; the defect register and the tests list the same defects; at most 3 tests are quarantined, each with an issue and a reason.
5. `docs/test-cases.md` is up to date (checked in CI).

**A release of the application is blocked when** a `high` risk case fails unexpectedly.

## 8. Reporting and metrics

The Playwright HTML report (traces, screenshots and videos of failed tests, merged across browsers) is published on GitHub Pages after every run on `main`. Run times, the share of time by area and the flake rate are measured by `npm run metrics` and recorded in [metrics.md](metrics.md). The policy for unstable tests is [flaky-test-policy.md](flaky-test-policy.md); the pipeline is described in [ci-cd.md](ci-cd.md).

## 9. Risks of this project

| Risk                                                                            | Mitigation                                                                                           |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| The suite grows into a copy of the API suite                                    | The layer rule; each test states the risk it covers                                                  |
| The Angular build is slow or heavy in CI                                        | Static build; measured: the application starts in about 3.5 minutes on a runner                      |
| Tests break when the application changes                                        | Locators by `data-test`; components so a change is made in one place                                 |
| Visual baselines differ between machines                                        | Made only in the container image; compared with no tolerance and matching on a second machine so far |
| One machine's measurements are mistaken for general ones                        | Metrics say where and how they were measured; CI numbers are separate                                |
| Unexplained one-off failures on the first run after a pause (two seen early on) | Not seen again in about 100 later runs; the repeat-run job looks for them every night                |
