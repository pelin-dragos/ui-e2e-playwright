/* The tests Playwright would run, as the conventions check and the test-case list read them.

   It asks Playwright itself, so there is no second parser to keep in step with the tests. Only
   the Chromium, quarantine and visual projects are listed: Firefox and WebKit run the same tests,
   and listing them too would count every test three times. */

import { execFileSync } from "node:child_process";
import type { ListedTest } from "../src/conventions.ts";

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

export function listTests(): ListedTest[] {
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
    { encoding: "utf8", shell: process.platform === "win32", maxBuffer: 32 * 1024 * 1024 },
  );
  const report = JSON.parse(output) as { suites: JsonSuite[] };
  const tests: ListedTest[] = [];
  for (const suite of report.suites) collect(suite, tests);
  return tests;
}
