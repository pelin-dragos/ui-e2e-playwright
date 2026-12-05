import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Optional local settings. In CI the values come from the environment instead.
if (existsSync(".env")) process.loadEnvFile(".env");

const isCi = Boolean(process.env["CI"]);

export default defineConfig({
  testDir: "./tests/e2e",

  // Tests are independent, so they can run in parallel. Each test owns its data (stage 2).
  fullyParallel: true,

  // A leftover `test.only` must never reach the main branch.
  forbidOnly: isCi,

  // No retries. A retry hides instability; the policy is to find the cause and, if it cannot
  // be fixed at once, quarantine the test with an issue (see docs/flaky-test-policy.md, stage 5).
  retries: 0,

  // Should a retry ever be switched on from the command line, a test that needed it still fails.
  failOnFlakyTests: true,

  // The application under test is one API process on this machine: with eight workers the answers
  // slow down until the waits run out, and the failures say nothing about the application. Four
  // workers were measured to keep the waits comfortable; two in CI, where the runner is smaller.
  workers: isCi ? 2 : 4,

  // The default wait for an expectation is 5 seconds; the API sometimes needs longer than that
  // when several tests use it at once (measured: first answers at 1.5 s under load).
  expect: { timeout: 10_000 },

  // The HTML report keeps traces and videos of failed tests; it is never opened automatically.
  reporter: [["list"], ["html", { open: "never" }]],

  use: {
    baseURL: process.env["TOOLSHOP_UI_URL"] ?? "http://localhost:4200",

    // The application marks its elements with `data-test`, not Playwright's default
    // `data-testid`, so `getByTestId` has to be told.
    testIdAttribute: "data-test",

    // Keep evidence only for tests that fail, so a green run stays small and fast.
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },

  projects: [
    {
      name: "chromium",
      testIgnore: "**/visual/**",
      testDir: "./tests/e2e",
      // Quarantined tests (docs/flaky-test-policy.md) run in their own project below.
      grepInvert: /@quarantine/,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      // The other two engines run on `main` and nightly (see .github/workflows/ci.yml).
      name: "firefox",
      testIgnore: "**/visual/**",
      testDir: "./tests/e2e",
      grepInvert: /@quarantine/,
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "webkit",
      testIgnore: "**/visual/**",
      testDir: "./tests/e2e",
      grepInvert: /@quarantine/,
      use: { ...devices["Desktop Safari"] },
    },
    {
      // Flaky tests under investigation. Their failures are reported but do not stop the build.
      name: "quarantine",
      testDir: "./tests/e2e",
      grep: /@quarantine/,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      // Compared with baselines made in the Playwright container only (see tests/visual/visual.spec.ts).
      // Inside the container "localhost" must still reach the application on the host, which is
      // what the host-resolver rule does; the page's own calls to localhost:8091 depend on it.
      name: "visual",
      testDir: "./tests/visual",
      use: {
        ...devices["Desktop Chrome"],
        launchOptions: {
          args: process.env["VISUAL_HOST"]
            ? [`--host-resolver-rules=MAP localhost ${process.env["VISUAL_HOST"]}`]
            : [],
        },
      },
    },
  ],
});
