/* Fails when a test does not follow the conventions in `src/conventions.ts`.

   It asks Playwright for the list of tests it would run and checks that list, so it sees exactly
   what the suite contains, with no second parser to keep in step. */

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { checkConventions, checkRegister, type ListedTest } from "../src/conventions.ts";

interface JsonTest {
  annotations: { type: string; description?: string }[];
}
interface JsonSpec {
  title: string;
  file: string;
  tags: string[];
  tests: JsonTest[];
}
interface JsonSuite {
  specs?: JsonSpec[];
  suites?: JsonSuite[];
}

function collect(suite: JsonSuite, into: ListedTest[]): void {
  for (const spec of suite.specs ?? []) {
    // Tags in the JSON list carry no "@"; the conventions are written the way tests are.
    into.push({
      title: spec.title,
      file: spec.file,
      tags: spec.tags.map((tag) => (tag.startsWith("@") ? tag : `@${tag}`)),
      annotations: spec.tests[0]?.annotations ?? [],
    });
  }
  for (const child of suite.suites ?? []) collect(child, into);
}

const output = execFileSync(
  "npx",
  [
    "playwright",
    "test",
    "--list",
    "--reporter=json",
    "--project=chromium",
    "--project=quarantine",
    "--project=visual",
  ],
  {
    encoding: "utf8",
    shell: process.platform === "win32",
    maxBuffer: 32 * 1024 * 1024,
  },
);
const report = JSON.parse(output) as { suites: JsonSuite[] };

const tests: ListedTest[] = [];
for (const suite of report.suites) collect(suite, tests);

const problems = [
  ...checkConventions(tests),
  ...checkRegister(tests, readFileSync("docs/defects.md", "utf8")),
];
if (problems.length > 0) {
  console.error(problems.map((p) => `- ${p}`).join("\n"));
  console.error(
    `\n${String(problems.length)} convention problem(s) in ${String(tests.length)} test(s).`,
  );
  process.exit(1);
}
console.log(`${String(tests.length)} test(s) follow the conventions.`);
