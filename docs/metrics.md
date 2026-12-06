# Metrics

Measured on the development machine (Windows 11, Docker Desktop, Chromium, one API process), against the application started by `npm run stack:up`, with `npm run metrics`. They describe this machine; the numbers measured in CI are in the section "In CI" below. Date: 2026-12-05. The suite had 38 browser tests.

## Workers: more is not faster here

| Workers | Runs | Median run | Slowest | Sum of test time per run |
| ------- | ---- | ---------- | ------- | ------------------------ |
| 1       | 3    | 71.3 s     | 75.2 s  | 69.7 s                   |
| 2       | 5    | 43.7 s     | 72.3 s  | 89.5 s                   |
| 4       | 20   | 24.4 s     | 35.0 s  | 96.1 s                   |
| 8       | 5    | 25.3 s     | 30.1 s  | 168.4 s                  |

Four workers cut the run from 71 s to 24 s. Eight give no further gain: the same tests take almost twice as long each (168 s of test time against 96 s) because the API is one process on the same machine. That is why the default is four workers locally and two in CI. Before the 10-second expectation wait was added, eight workers also made a contact-form test fail in 2 of 3 runs.

## Stability

- Runs of the full suite with the final tests: 33 in the series above, all 38 tests passing in every run; **0 of 38 tests changed result (flake rate 0.0%)**.
- Earlier in the stage, a 12-run and a 30-run series found one real flake, in the accessibility test of the category page (and, by a longer repeat, of the home page): the page was scanned before its category filter had been drawn, so rules the filter breaks were missing and reported as "fixed". It failed in 7 of 80 repeated runs. The test now waits for the filter; 240 and 180 repeated runs afterwards passed. This is the kind of flake the metrics are there to find, and the cause was in the test, not the application.
- One failure in a 30-run series was my own: a scratch test file was in the folder while the series ran. It is not counted.
- Retries are off, so every number above is a first-attempt result.
- Time to first failure: no run failed in the final series, so there is no figure. The script reports it when a run fails.

## Where the time goes (4 workers, 20 runs)

| Area (spec file) | Share of test time |
| ---------------- | ------------------ |
| accessibility    | 16%                |
| defects          | 16%                |
| checkout         | 12%                |
| auth             | 11%                |
| cart             | 8%                 |
| catalogue        | 8%                 |
| language         | 7%                 |
| account          | 6%                 |
| admin            | 6%                 |
| responsive       | 5%                 |
| contact          | 4%                 |
| home             | 2%                 |

| Slowest tests (mean)                                                           | Time  |
| ------------------------------------------------------------------------------ | ----- |
| checkout.spec.ts > a signed-in customer buys a product and pays on delivery    | 6.7 s |
| account.spec.ts > a visitor registers through the form and can then sign in    | 5.0 s |
| checkout.spec.ts > the order cannot be placed until a payment method is chosen | 4.5 s |
| cart.spec.ts > changing the quantity recalculates the line and the total       | 4.3 s |
| cart.spec.ts > adding a product puts it in the cart and updates the cart count | 3.7 s |

Accessibility scans and the known-defect tests are a third of the test time together; the slowest single test is the checkout, which goes through five steps and creates an order.

## In CI

Measured on GitHub-hosted runners, with two workers:

- **Pull-request job (Chromium):** about 5 minutes: installing the browser 20 s, starting the application 3 min 29 s, the 38 tests 39 s, then the visual comparison.
- **Repeated runs (nightly path, run by hand once):** 5 runs of the 38 tests, 46.5 s each, 0 tests changed result.
- The visual baselines, made on Windows in the Playwright container, matched on the runner with no tolerance.
- The first real scheduled nightly run has not happened yet at the time of writing.

## How to reproduce

```
npm run stack:up
npm run metrics -- --runs 20 --workers 4
```
