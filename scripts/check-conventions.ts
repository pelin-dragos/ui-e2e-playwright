/* Fails when a test does not follow the conventions in `src/conventions.ts`, or when the
   defect register and the tests disagree. */

import { readFileSync } from "node:fs";
import { checkConventions, checkRegister } from "../src/conventions.ts";
import { listTests } from "./list-tests.ts";

const tests = listTests();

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
