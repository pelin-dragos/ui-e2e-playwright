# ui-e2e-playwright

[![CI](https://github.com/pelin-dragos/ui-e2e-playwright/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/pelin-dragos/ui-e2e-playwright/actions/workflows/ci.yml)

End-to-end UI tests for [Toolshop 2.0](https://github.com/testsmith-io/practice-software-testing), an open-source practice web shop, written with Playwright and TypeScript. It is the browser-side companion of [api-test-automation-pytest](https://github.com/pelin-dragos/api-test-automation-pytest): the API project tests the rules, this one tests what only shows in a browser.

**What is in it:** 42 test cases (38 browser tests, 4 visual), each with a case ID, a risk and a kind; accessibility scans with a known-violations policy; a register of 5 application defects, each kept as an expected-failure test; a flaky-test policy with no retries; a CI pipeline that runs three browsers and publishes the report; 66 unit tests of the framework (97.9% statements, 94.6% branches).

![A test buys a product and pays on delivery](docs/assets/checkout.gif)

_One test (CHK-001): a signed-in customer buys a product and pays on delivery. Recorded from a real run; the customer is created through the API, so the test starts at the product page._

- **Report of the last run on `main`:** https://pelin-dragos.github.io/ui-e2e-playwright/
- **Test cases:** [docs/test-cases.md](docs/test-cases.md) (generated from the tests)
- **Strategy and decisions:** [docs/test-strategy.md](docs/test-strategy.md), [docs/adr/](docs/adr/README.md)

## Quick start

Requirements: Node 22 (22.18 or later), Docker, Git.

```bash
npm ci                          # install pinned dependencies
npx playwright install chromium # the browser the tests drive
npm run stack:up                # clone Toolshop 2.0, build, start API + database + UI, seed data
npm test                        # run the end-to-end tests
npm run stack:down              # stop and clean up
```

`npm run stack:reset` gives fresh data without rebuilding. The application is cloned at run time from the upstream repository at a pinned tag and commit; its code is never copied here. The first `stack:up` takes a few minutes (the UI is built once).

| Command                                     | What it does                                                            |
| ------------------------------------------- | ----------------------------------------------------------------------- |
| `npm test`                                  | the browser tests on Chromium                                           |
| `npx playwright test --project=firefox`     | the same on Firefox (or `webkit`)                                       |
| `npm run test:visual`                       | visual comparison, inside the Playwright container                      |
| `npm run test:unit`                         | unit tests of the helpers, with a coverage gate                         |
| `npm run check:conventions`                 | every test has a case ID, a risk and a kind; defects match the register |
| `npm run docs:cases`                        | regenerate `docs/test-cases.md`                                         |
| `npm run metrics -- --runs 10`              | repeat the suite and report times and flaky tests                       |
| `npm run lint`, `typecheck`, `format:check` | the static checks                                                       |

## What runs where

| Part                       | Address               | Notes                                   |
| -------------------------- | --------------------- | --------------------------------------- |
| UI (Angular, static build) | http://localhost:4200 | built once, served by nginx             |
| API                        | http://localhost:8091 | the UI is already configured to call it |
| Mail catcher               | http://localhost:1080 | shows the e-mails the application sends |

## How it is built

- **A UI test earns its place by a risk only a browser shows.** Data is made through the API; rules the API project already covers are not retested here ([layer rule](docs/test-strategy.md#2-the-layer-rule)).
- **A test owns its data.** Each test registers its own customer and deletes it afterwards, even when it fails, so tests run in parallel and in any order.
- **Components and fixtures, not page objects** ([ADR 0002](docs/adr/0002-components-and-fixtures-instead-of-page-objects.md)). Elements are located by the application's `data-test` attribute.
- **Every test is identifiable.** A case ID, a risk (`high`, `medium`, `low`) and a kind (`@smoke`, `@regression`, `@negative`); `check:conventions` fails the build otherwise.
- **No retries, no fixed pauses** ([policy](docs/flaky-test-policy.md), [ADR 0003](docs/adr/0003-no-retries-no-shards.md)). Tests wait for the application, never for time.
- **Known defects are expected failures** ([register](docs/defects.md), [ADR 0005](docs/adr/0005-known-defects-are-expected-failures.md)): the build stays green while a defect exists and goes red the day it is fixed.
- **Accessibility: only a change fails** ([ADR 0006](docs/adr/0006-accessibility-only-a-change-fails.md)).
- **Visual baselines come only from the container** ([ADR 0004](docs/adr/0004-visual-baselines-only-from-the-container.md)).

## Metrics

Measured, details and method in [docs/metrics.md](docs/metrics.md):

- **Run time on the development machine:** 71 s with one worker, 24 s with four; eight workers are no faster (25 s). Default: four locally, two in CI.
- **In CI** (GitHub runner): the pull-request job takes about 5 minutes, of which starting the application is 3.5 minutes and the tests about 40 seconds.
- **Flake rate:** 0 of 38 tests changed result in 33 local runs and in the repeated runs on a runner (retries off). One real flake was found along the way, in an accessibility scan that did not wait for the page to be drawn; it is fixed.

## CI/CD

Pull requests: lint, types, format, unit tests, conventions check and up-to-date test-case list, then the browser tests on Chromium and the visual comparison. `main` and the nightly run: the same on Chromium, Firefox and WebKit, one merged HTML report published to GitHub Pages, and (nightly) repeated runs to look for flaky tests. Actions are pinned by commit SHA and the report is published with plain `git` ([ADR 0007](docs/adr/0007-publish-the-report-without-third-party-actions.md)). Details: [docs/ci-cd.md](docs/ci-cd.md).

## Not covered

Other payment methods, guest checkout, password reset by e-mail, profile and favourites, brand and category filters, pagination, most of administration, the chat widget, and anything needing an external identity provider. The reasons are in [docs/test-strategy.md](docs/test-strategy.md#6-out-of-scope-and-why).

## Layout

```
tests/e2e/             the end-to-end tests
tests/visual/          visual regression tests and their baselines (container only)
tests/unit/            unit tests of the helpers (Vitest)
a11y/                  known accessibility violations, by page and rule
docs/                  strategy, ADRs, defects, policy, metrics, CI/CD, generated test cases
src/fixtures.ts        setup and cleanup handed to tests: customer, signed-in page, components
src/components/        parts of the interface (locators and actions, no assertions)
src/api/               API client, self-renewing token, data setup operations
src/data/              builders for unique test data
src/meta.ts            case ID, risk and kind of a test
src/conventions.ts     the rules behind `check:conventions`
docker/                the application under test: API, web server, database, mail catcher, UI
scripts/               stack control, metrics, conventions check, test-case list, visual run
playwright.config.ts   test id attribute, evidence on failure, no retries
```

## Contributing and licence

See [CONTRIBUTING.md](CONTRIBUTING.md). Licensed under the [MIT licence](LICENSE). Toolshop is a separate project (MIT, tag 2.0) and is cloned at run time, not included.
