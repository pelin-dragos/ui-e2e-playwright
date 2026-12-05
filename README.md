# ui-e2e-playwright

End-to-end UI tests for [Toolshop 2.0](https://github.com/testsmith-io/practice-software-testing), an open-source practice web shop, written with Playwright and TypeScript.

> **Status: work in progress (stage 1 of 7).** The foundation is in place: one command starts the application, one test passes. The framework, the flows and the pipeline are built stage by stage; this README grows with them.

## Quick start

Requirements: Node 22, Docker, Git.

```bash
npm ci                          # install pinned dependencies
npx playwright install chromium # the browser the tests drive
npm run stack:up                # clone Toolshop 2.0, build, start API + database + UI, seed data
npm test                        # run the tests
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

## Layout

```
tests/e2e/             the tests
docker/compose.yml     the application under test: API, web server, database, mail catcher, UI
docker/ui.Dockerfile   builds the Angular UI from the cloned upstream sources
scripts/toolshop.mjs   fetch (pinned version), up, reset, down
playwright.config.ts   test id attribute, evidence on failure, no retries
```
