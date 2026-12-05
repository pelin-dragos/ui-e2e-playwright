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

  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
