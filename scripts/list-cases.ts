/* Writes docs/test-cases.md from the tests. With --check it only compares, and fails when the
   file is out of date (used in CI). */

import { readFileSync, writeFileSync } from "node:fs";
import { renderTestCases } from "../src/test-cases-doc.ts";
import { listTests } from "./list-tests.ts";

const target = "docs/test-cases.md";
const wanted = renderTestCases(listTests());

if (process.argv.includes("--check")) {
  // Compare without line-ending differences: the file is committed with LF, Windows may write CRLF.
  const current = readFileSync(target, "utf8").replaceAll("\r\n", "\n");
  if (current !== wanted) {
    console.error(`${target} is out of date. Run: npm run docs:cases`);
    process.exit(1);
  }
  console.log(`${target} is up to date.`);
} else {
  writeFileSync(target, wanted);
  console.log(`Wrote ${target}.`);
}
