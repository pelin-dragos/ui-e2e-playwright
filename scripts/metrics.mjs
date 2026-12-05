// Runs the browser tests several times and reports what the runs show: how long a run takes, which
// areas take the time, and whether any test changed its result between runs (a flaky test).
//
//   node scripts/metrics.mjs --runs 10 --workers 4 [--out docs/metrics-run.md]
//
// The application must be running (`npm run stack:up`). Every run uses the same data and the same
// code; a test that passes in one run and fails in another is reported and the exit code is 1.

import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";

function arg(name, fallback) {
  const at = process.argv.indexOf(`--${name}`);
  return at === -1 ? fallback : process.argv[at + 1];
}
const runs = Number(arg("runs", "5"));
const workers = arg("workers", "4");
const out = arg("out", "");

// Not under test-results: Playwright empties that folder at the start of every run.
mkdirSync(".metrics", { recursive: true });

// Error messages carry terminal colour codes; keep the first lines, as plain text.
const COLOUR = new RegExp(String.fromCharCode(27) + "\\[[0-9;]*m", "g");
function firstLines(message = "") {
  return message.replace(COLOUR, "").split(String.fromCharCode(10)).slice(0, 6).join(" | ");
}

function flatten(suite, file, into) {
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests) {
      const result = test.results.at(-1);
      into.push({
        key: `${spec.file} > ${spec.title}`,
        area: basename(spec.file).replace(".spec.ts", ""),
        // "expected" covers passing tests and expected failures (documented defects).
        ok: test.status === "expected" || test.status === "skipped",
        error: firstLines(result?.error?.message),
        duration: result?.duration ?? 0,
        start: result ? Date.parse(result.startTime) : 0,
      });
    }
  }
  for (const child of suite.suites ?? []) flatten(child, file, into);
}

const perRun = [];
for (let i = 1; i <= runs; i += 1) {
  const file = `.metrics/run-${String(i)}.json`;
  const result = spawnSync(
    "npx",
    ["playwright", "test", "--project=chromium", `--workers=${workers}`, "--reporter=json"],
    {
      env: { ...process.env, PLAYWRIGHT_JSON_OUTPUT_FILE: file },
      shell: process.platform === "win32",
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    },
  );
  const report = JSON.parse(readFileSync(file, "utf8"));
  const tests = [];
  for (const suite of report.suites) flatten(suite, suite.file, tests);
  // A run that executed nothing is a broken run, not a clean one: say why instead of reporting zeros.
  if (tests.length === 0) {
    throw new Error(
      `Run ${String(i)} found no tests. Playwright said:
${(result.stderr ?? "").slice(-1500)}${(result.stdout ?? "").slice(0, 500)}`,
    );
  }
  perRun.push({
    wallMs: report.stats.duration,
    startedAt: Date.parse(report.stats.startTime),
    tests,
    exit: result.status,
  });
  process.stderr.write(
    `run ${String(i)}/${String(runs)}: ${(report.stats.duration / 1000).toFixed(1)} s, ` +
      `${String(tests.filter((t) => !t.ok).length)} failed\n`,
  );
}

const sorted = (values) => [...values].sort((a, b) => a - b);
const percentile = (values, p) => {
  const s = sorted(values);
  return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)];
};
const seconds = (ms) => (ms / 1000).toFixed(1);

const walls = perRun.map((r) => r.wallMs);
const keys = [...new Set(perRun.flatMap((r) => r.tests.map((t) => t.key)))];
const outcomes = new Map(
  keys.map((k) => [k, perRun.flatMap((r) => r.tests.filter((t) => t.key === k).map((t) => t.ok))]),
);
const flaky = keys.filter((k) => new Set(outcomes.get(k)).size > 1);
const alwaysFailing = keys.filter((k) => outcomes.get(k).every((ok) => !ok));
const failures = perRun.flatMap((r, i) =>
  r.tests.filter((t) => !t.ok).map((t) => `run ${String(i + 1)}: ${t.key}: ${t.error}`),
);
const failedRuns = perRun.filter((r) => r.tests.some((t) => !t.ok)).length;

// Time to first failure: from the start of a run to the start of its first failing test.
const firstFailures = perRun
  .map((r) => {
    const failing = r.tests.filter((t) => !t.ok).map((t) => t.start);
    return failing.length ? Math.min(...failing) - r.startedAt : undefined;
  })
  .filter((v) => v !== undefined);

const total = perRun.reduce((sum, r) => sum + r.tests.reduce((s, t) => s + t.duration, 0), 0);
const byArea = new Map();
for (const r of perRun)
  for (const t of r.tests) byArea.set(t.area, (byArea.get(t.area) ?? 0) + t.duration);
const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
const slow = keys
  .map((k) => [
    k,
    mean(perRun.flatMap((r) => r.tests.filter((t) => t.key === k).map((t) => t.duration))),
  ])
  .sort((a, b) => b[1] - a[1])
  .slice(0, 5);

const lines = [
  `Runs: ${String(runs)}, workers: ${workers}, tests per run: ${String(keys.length)}.`,
  "",
  "| Measure | Value |",
  "| --- | --- |",
  `| Run duration, median | ${seconds(percentile(walls, 50))} s |`,
  `| Run duration, slowest | ${seconds(Math.max(...walls))} s |`,
  `| Run duration, fastest | ${seconds(Math.min(...walls))} s |`,
  `| Runs with at least one failure | ${String(failedRuns)} of ${String(runs)} |`,
  `| Time to first failure | ${firstFailures.length ? `${seconds(percentile(firstFailures, 50))} s (median of ${String(firstFailures.length)} failing runs)` : "no failing run"} |`,
  `| Tests that changed result between runs | ${String(flaky.length)} of ${String(keys.length)} (${((flaky.length / keys.length) * 100).toFixed(1)}%) |`,
  `| Tests that failed in every run | ${String(alwaysFailing.length)} |`,
  `| Sum of test time per run (all workers added) | ${seconds(total / runs)} s |`,
  "",
  "| Area (spec file) | Share of test time |",
  "| --- | --- |",
  ...[...byArea.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([area, ms]) => `| ${area} | ${((ms / total) * 100).toFixed(0)}% |`),
  "",
  "| Slowest tests (mean) | Time |",
  "| --- | --- |",
  ...slow.map(([k, ms]) => `| ${k} | ${seconds(ms)} s |`),
  "",
  ...(failures.length ? ["Failures:", ...failures.map((f) => `- ${f}`), ""] : []),
  flaky.length ? `Flaky: ${flaky.join("; ")}` : "No test changed its result between runs.",
];
const text = lines.join("\n") + "\n";
console.log(text);
if (out) writeFileSync(out, text);
process.exit(flaky.length || alwaysFailing.length ? 1 : 0);
