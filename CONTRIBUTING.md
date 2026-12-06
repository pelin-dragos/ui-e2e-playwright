# Contributing

Thank you for looking. This is a portfolio project, but it is kept to the standard of a team repository.

## Set up

```bash
npm ci
npx playwright install chromium
npm run stack:up          # needs Docker
```

Git hooks (lint-staged: ESLint and Prettier on staged files) are installed by `npm ci`.

## Workflow

1. Branch from `main`: `feat/...`, `fix/...`, `docs/...`, `ci/...`.
2. Make the change. Run the checks locally (below).
3. Open a pull request. Fill in the template. CI must be green.
4. Squash-merge. The pull request title becomes the commit message, so write it as a [Conventional Commit](https://www.conventionalcommits.org/): `feat:`, `fix:`, `test:`, `docs:`, `ci:`, `deps:`, `refactor:`.

## Checks before you push

```bash
npm run lint && npm run typecheck && npm run format:check
npm run test:unit                 # coverage gate 95% statements / 90% branches
npm run check:conventions
npm run docs:cases                # regenerate docs/test-cases.md
npm test                          # needs the application running
```

## Writing a test

- First ask: does this risk only show in a browser? If the API can answer it, it belongs in the [API project](https://github.com/pelin-dragos/api-test-automation-pytest). See the [layer rule](docs/test-strategy.md#2-the-layer-rule).
- Every test has a unique case ID, a risk and a kind through `meta(...)` in `src/meta.ts` (for example `AUTH-005`, `high`, `@regression`). `npm run check:conventions` enforces it.
- Get data from the fixtures (`customer`, `signedInPage`, `adminPage`, `product`, `cleanup`): each test creates and cleans up its own data. Never depend on another test.
- Locate by `getByTestId`. Put locators and actions in a component in `src/components/`; keep assertions in the test.
- Wait for the application (a response, an element, a value), never for time. The linter rejects `waitForTimeout` and `networkidle`.
- A test that documents a known application defect uses `metaForDefect`, gets an ID `UI-DEF-nnn` and a row in `docs/defects.md`.
- No retries. A test that is unstable is investigated first; the [policy](docs/flaky-test-policy.md) says when it may be quarantined (cap 3, with an issue).
- A new visual baseline is made only with `npm run test:visual:update` (container).
- No secrets in the repository. Test accounts are created at run time and deleted afterwards.
- Everything in the repository is written in English.

## Application under test

Toolshop is pinned to tag **2.0** (MIT) and is cloned at run time. Later upstream tags are not under a free licence: do not copy any of its code or assets into this repository.
