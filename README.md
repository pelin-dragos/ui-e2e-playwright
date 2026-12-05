# ui-e2e-playwright

[![CI](https://github.com/pelin-dragos/ui-e2e-playwright/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/pelin-dragos/ui-e2e-playwright/actions/workflows/ci.yml)

End-to-end UI tests for [Toolshop 2.0](https://github.com/testsmith-io/practice-software-testing), an open-source practice web shop, written with Playwright and TypeScript.

> **Status: work in progress (stage 5 of 7).** The foundation, the framework core, the critical flows, accessibility, language and responsive checks, a defect register, visual regression, a flaky-test policy and measured run metrics are in place: 38 browser tests plus 4 visual ones pass against the application, and the helpers they stand on are unit tested. The full pipeline and the final documents are built stage by stage; this README grows with them.

## Quick start

Requirements: Node 22, Docker, Git.

```bash
npm ci                          # install pinned dependencies
npx playwright install chromium # the browser the tests drive
npm run stack:up                # clone Toolshop 2.0, build, start API + database + UI, seed data
npm test                        # run the end-to-end tests
npm run test:visual             # visual comparison, inside the Playwright container
npm run test:unit               # unit tests of the helpers, with a coverage gate
npm run check:conventions       # every test has a case ID, a risk and a kind
npm run metrics -- --runs 10    # repeat the suite and report times and flaky tests
npm run stack:down              # stop and clean up
```

`npm run stack:reset` gives fresh data without rebuilding. The application is cloned at run time from the upstream repository at a pinned tag and commit; its code is never copied here.

## What runs where

| Part                       | Address               | Notes                                   |
| -------------------------- | --------------------- | --------------------------------------- |
| UI (Angular, static build) | http://localhost:4200 | built once, served by nginx             |
| API                        | http://localhost:8091 | the UI is already configured to call it |
| Mail catcher               | http://localhost:1080 | shows the e-mails the application sends |

## Decisions so far

- **The UI is built once and served as static files**, not run with `ng serve` as upstream does. Measured on the development machine: a cold build takes about a minute (dependencies 25 s, build 21 s) and the image is 140 MB; the whole stack, from a clean clone, starts in under four minutes. A static build starts at once and behaves like a deployed site.
- **The stack is repeated here** instead of shared with the API test project, so each project starts with one command on its own.
- **`data-test` is the test id attribute.** The application marks its elements with it (about 240 distinct values), so tests locate elements by `getByTestId` rather than by CSS.
- **No retries.** A retry hides instability.
- **A test owns its data.** Each test registers its own customer through the API and deletes it afterwards, even when the test fails. No test signs in as a shared account, so tests run in parallel and in any order.
- **The UI is used only for what a test is about.** Signing in through the form is tested once; every other test that needs a signed-in customer gets one by placing a token the way the application does (`signedInPage` fixture).
- **Tokens renew themselves.** Toolshop tokens last five minutes; the administrator client behind the cleanup logs in again shortly before expiry and never retries a rejected token.
- **Every test is identifiable.** A case ID, a risk level and a kind (`@smoke`, `@regression`, `@negative`) are required, and `npm run check:conventions` fails the build when one is missing or reused.
- **Four workers locally, two in CI.** The application under test is one API process on the same machine; with eight workers the answers slowed until waits ran out, and the failures said nothing about the application.
- **Where a test must wait, it waits for the application, not for time.** For example, adding to the cart takes two calls, and the test continues only after the second one answers.
- **A customer who placed an order stays.** The API has no way to delete an invoice, so it refuses to delete that customer (409). The cleanup accepts exactly that answer and no other; the leftover goes with `npm run stack:reset`.
- **Accessibility: only a change fails.** An axe scan (WCAG 2.0/2.1 A and AA) runs on six pages. Violations the application already has are listed by page and rule in `a11y/known-violations.json`, each pointing to a defect; the test fails on a new violation and also when a listed one disappears, so the list stays true. It lists rules, not elements, so a new element that breaks a listed rule is not caught.
- **Known defects are expected failures.** `docs/defects.md` is the register (`UI-DEF-nnn`). Each defect has a test that asserts the correct behaviour and is marked as an expected failure: it fails today, and starts failing the build the day the defect is fixed. `check:conventions` keeps the register and the tests in step.
- **Visual baselines are made in the container only.** Fonts and anti-aliasing differ between operating systems, so `npm run test:visual:update` runs inside the official Playwright image (same version as the dependency) and the baselines it writes are the only ones accepted. The visual tests are not part of `npm test`.
- **Secrets are masked** before they reach an error message or a report.

## Metrics

Measured on the development machine, details in [docs/metrics.md](docs/metrics.md):

- **Run time:** 71 s with one worker, 24 s with four. Eight workers are no faster (25 s) and make each test slower, so the default is four locally and two in CI.
- **Flake rate:** 0 of 38 tests changed result in 33 full runs (retries off). A flake found earlier in the stage, in the accessibility scan of the category page, was a test that did not wait for the page to be fully drawn; it is fixed.
- **Policy:** [docs/flaky-test-policy.md](docs/flaky-test-policy.md): no retries, no fixed pauses (the linter rejects them), isolation by default, a quarantine capped at three tests.

## CI/CD

Pull requests: lint, types, format, unit tests, conventions check, then the browser tests on Chromium and the visual comparison. `main` and the nightly run: the same on Chromium, Firefox and WebKit, one merged HTML report published to GitHub Pages, and (nightly) repeated runs to look for flaky tests. Details and the reasons, including why the suite is not sharded, are in [docs/ci-cd.md](docs/ci-cd.md).

## Layout

```
tests/e2e/             the end-to-end tests
tests/visual/          visual regression tests and their baselines (container only)
tests/unit/            unit tests of the helpers (Vitest)
a11y/                  known accessibility violations, by page and rule
docs/defects.md        register of known defects
src/fixtures.ts        setup and cleanup handed to tests: customer, signed-in page, components
src/components/        header, login form, product grid (locators and actions, no assertions)
src/api/               API client, self-renewing token, user operations for data setup
src/data/              builders for unique test data
src/meta.ts            case ID, risk and kind of a test
src/conventions.ts     the rules behind `check:conventions`
docker/compose.yml     the application under test: API, web server, database, mail catcher, UI
docker/ui.Dockerfile   builds the Angular UI from the cloned upstream sources
scripts/toolshop.mjs   fetch (pinned version), up, reset, down
playwright.config.ts   test id attribute, evidence on failure, no retries
```
