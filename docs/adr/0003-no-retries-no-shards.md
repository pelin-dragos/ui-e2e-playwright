# 0003. No retries; browsers in a matrix, tests not sharded

**Context.** The usual answers to a slow or unstable UI suite are retries and splitting the suite across machines. Retries can hide real problems; splitting costs a new environment per piece.

**Decision.**

1. No retries (`retries: 0`, and `failOnFlakyTests` on). A flaky test is investigated, fixed or quarantined with an issue (cap: 3). See `docs/flaky-test-policy.md`.
2. Parallel workers inside one run (four locally, two in CI), not shards. On GitHub the browser install took 20 s, starting the application 3 min 29 s and the 38 tests 39 s, so a second job would add 3.5 minutes to save under 20 seconds.
3. The CI matrix is across browsers: Chromium on pull requests; Chromium, Firefox and WebKit on `main` and nightly.

**Consequences.**

- 71 s with one worker became 24 s with four; eight workers gave no gain (25 s) and made each test slower, because the API is one process.
- The metrics found one real flake, a test that scanned a page before it was fully drawn (7 failures in 80 repeated runs); it was fixed in the test. A retry would have hidden it.
- If the tests ever take longer than the start of the application, sharding is a one-line change to the matrix.
