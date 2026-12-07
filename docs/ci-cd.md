# CI/CD

One workflow, `.github/workflows/ci.yml`, covers pull requests, `main` and the nightly run.

## Jobs

| Job                                  | When                    | What it proves                                                                                                                                                             |
| ------------------------------------ | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lint, types, format and unit tests   | always                  | ESLint, `tsc`, Prettier, the unit tests with a coverage gate, and `check:conventions` (every test has a case ID, a risk and a kind; the defect register matches the tests) |
| End-to-end tests (chromium)          | always                  | the browser tests against a freshly built application, then the visual comparison in the Playwright container                                                              |
| End-to-end tests (firefox), (webkit) | `main`, nightly, manual | the same tests on the other two engines                                                                                                                                    |
| Repeated runs                        | nightly, manual         | 5 more runs of the suite on Chromium; fails if any test changes result (a flaky test), numbers go to the job summary                                                       |
| Merge the reports                    | always                  | the blob reports of all browsers merged into one HTML report, kept as an artifact for 14 days                                                                              |
| Publish the report                   | `main`, nightly         | the merged report on GitHub Pages (latest only)                                                                                                                            |

`fail-fast` is off: one failing browser does not hide the result of the others.

## Why the tests are not sharded

Playwright can split a suite across machines (`--shard=1/3`). Here it would cost more than it saves. Measured on the first run on GitHub: installing the browser took 20 s, starting the application (clone, build, database seed) took 3 min 29 s, and the 38 tests took 39 s. A second job would add the 3.5-minute start to save less than 20 seconds. The matrix is therefore across browsers, where each job answers a different question, and the suite stays in one piece per browser. If the suite grows to where the tests take longer than the start, sharding is a one-line change to the matrix.

## Speed and cost

- npm packages are cached by `setup-node`; the browsers by `actions/cache`, keyed by the lock file.
- Runs of the same pull request cancel each other; runs on `main` never do, so each merge keeps its report.
- Every job has a `timeout-minutes`.
- Two workers on the runner (`playwright.config.ts`), four locally; see `docs/metrics.md`.

## Reports and failures

- Each browser job uploads a blob report, `blob-report-<browser>`; the `report` job merges them into `playwright-report`. A failed test keeps its trace, screenshot and video in the report.
- A failed browser job also uploads `failure-evidence-<browser>`: the raw `test-results/` and the container logs.
- Visual differences, if any, appear in the job log and in `failure-evidence-chromium`.
- Published report: https://pelin-dragos.github.io/ui-e2e-playwright/ (after the first run on `main` and with Pages set to the `gh-pages` branch).

## Supply chain

- Every action is pinned to a full commit SHA, with the version in a comment. Dependabot proposes updates weekly (`.github/dependabot.yml`), grouped: actions, the Playwright packages (a Playwright update also changes the container image of the visual baselines, so it is reviewed on its own) and the other tools.
- The default token is read-only (`permissions: contents: read`). Only the publish job gets `contents: write`, and only to push `gh-pages`. The report is pushed with plain `git`, with no third-party deployment action (the reasoning of ADR 7 in the API test project).
- No secrets are used. The Toolshop administrator credentials in `src/config.ts` belong to a disposable database and are public in the upstream documentation.
- The workflow runs on `pull_request`, not `pull_request_target`, so code from a fork never runs with write access.

## Quality gate (branch protection)

`.github/rulesets/main.json` is the ruleset for `main`: no deletion, no force-push, linear history, changes only through a pull request with resolved conversations, and these checks must pass with the branch up to date:

`Lint, types, format and unit tests` and `End-to-end tests (chromium)`.

Firefox and WebKit are not required checks: they run after the merge, so a browser-specific failure shows up on `main` and in the nightly run without blocking every pull request.

To apply it:

```powershell
gh api repos/pelin-dragos/ui-e2e-playwright/rulesets --method POST --input .github/rulesets/main.json
```

## Measured on GitHub's runners

- Pull request, Chromium job: about 5 minutes (browser 20 s, application start 3.5 min, tests 40 s, visual comparison about 40 s).
- Repeated runs (manual run, 2 workers): 38 tests in 46.5 s per run, 5 runs, 0 of 38 tests changed result. Two workers on the runner take about twice as long as four on the development machine (24 s), which is why the numbers differ from `docs/metrics.md`.
- First manual run of the repeat step reported "0 tests" and still passed: the visual step runs in a container as root and left files the next Playwright run could not clear. The step now runs before the visual one, and the script fails when a run finds no tests, so an empty result can no longer look clean.

## Known limits

- The visual baselines were made on one machine (Docker Desktop on Windows) and compared on GitHub's runners: all four pictures matched with no tolerance, in every run so far. If a sub-pixel difference ever appears, a small tolerance is a decision to make from that real difference.
- The nightly run's repeated-run step uses two workers, matching CI, not the four measured locally.

## Security scan

A separate workflow, `.github/workflows/security.yml`, calls the reusable scan of
[security-automation-ci](https://github.com/pelin-dragos/security-automation-ci), pinned to its
release `v1.0.0`: Semgrep, Trivy and a check for committed secrets, on every pull request and
on `main`. A new high or critical finding fails it. It is not a required check of the branch
ruleset. Exceptions are decided in that repository, with an owner, a reason and an expiry date.
