/* The conventions every test must follow, and the check that enforces them.

   A test that is hard to identify cannot be traced to a risk, a requirement or a defect, and
   a suite nobody can sort by risk cannot be run in order of importance. So every test carries
   a case ID, a risk level and a known kind (`smoke` or `regression`), and the check below
   fails the build when one does not. It reads the list that Playwright itself produces, so
   it sees exactly the tests that would run. */

export const RISKS = ["high", "medium", "low"] as const;
export type Risk = (typeof RISKS)[number];

export const KINDS = ["smoke", "regression", "negative"] as const;
export type Kind = (typeof KINDS)[number];

/** Tags that are not a kind: a quarantined test also carries a kind. */
const EXTRA_TAGS = ["quarantine"] as const;

/** At most this many tests may be quarantined at once. More means the policy is failing. */
export const MAX_QUARANTINED = 3;

const QUARANTINE_NOTE = /^FLAKY-\d{3}: \S.{9,}$/;
const CASE_ID = /^[A-Z]{2,5}-\d{3}$/;
const DEFECT_ID = /^UI-DEF-\d{3}$/;

export interface ListedTest {
  /** Title, with the file, to locate the test in a message. */
  readonly title: string;
  readonly file: string;
  readonly tags: readonly string[];
  readonly annotations: readonly { type: string; description?: string | undefined }[];
}

function describe(test: ListedTest): string {
  return `${test.file}: "${test.title}"`;
}

/** Returns one message per broken rule. An empty list means the suite follows the conventions. */
export function checkConventions(tests: readonly ListedTest[]): string[] {
  const problems: string[] = [];
  const seen = new Map<string, ListedTest>();

  for (const test of tests) {
    const cases = test.annotations.filter((a) => a.type === "case");
    const risks = test.annotations.filter((a) => a.type === "risk");
    const defects = test.annotations.filter((a) => a.type === "defect");

    if (cases.length !== 1) {
      problems.push(`${describe(test)} needs exactly one case ID (found ${String(cases.length)})`);
    } else {
      const id = cases[0]?.description ?? "";
      if (!CASE_ID.test(id)) {
        problems.push(`${describe(test)} has a case ID that is not like AUTH-001: "${id}"`);
      } else {
        const first = seen.get(id);
        if (first) {
          problems.push(
            `${describe(test)} reuses case ID ${id}, already used by ${describe(first)}`,
          );
        } else {
          seen.set(id, test);
        }
      }
    }

    if (risks.length !== 1) {
      problems.push(
        `${describe(test)} needs exactly one risk level (found ${String(risks.length)})`,
      );
    } else {
      const risk = risks[0]?.description ?? "";
      if (!(RISKS as readonly string[]).includes(risk)) {
        problems.push(`${describe(test)} has an unknown risk "${risk}" (use ${RISKS.join(", ")})`);
      }
    }

    const kinds = test.tags.filter((t) =>
      (KINDS as readonly string[]).includes(t.replace(/^@/, "")),
    );
    if (kinds.length === 0) {
      problems.push(
        `${describe(test)} needs one of the tags ${KINDS.map((k) => `@${k}`).join(", ")}`,
      );
    }
    for (const tag of test.tags) {
      const name = tag.replace(/^@/, "");
      if (
        !(KINDS as readonly string[]).includes(name) &&
        !(EXTRA_TAGS as readonly string[]).includes(name)
      ) {
        problems.push(`${describe(test)} has an unknown tag "${tag}"`);
      }
    }

    const quarantines = test.annotations.filter((a) => a.type === "quarantine");
    const tagged = test.tags.some((t) => t.replace(/^@/, "") === "quarantine");
    if (tagged !== quarantines.length > 0) {
      problems.push(
        `${describe(test)} needs both the @quarantine tag and a quarantine note, or neither`,
      );
    }
    for (const note of quarantines) {
      if (!QUARANTINE_NOTE.test(note.description ?? "")) {
        problems.push(
          `${describe(test)} has a quarantine note that is not like "FLAKY-001: reason of at least ten characters"`,
        );
      }
    }

    const expectedFailures = test.annotations.filter((a) => a.type === "fail");
    for (const defect of defects) {
      if (!expectedFailures.some((fail) => fail.description === defect.description)) {
        problems.push(
          `${describe(test)} documents ${defect.description ?? "a defect"} but is not an expected failure (use metaForDefect)`,
        );
      }
    }

    for (const defect of defects) {
      if (!DEFECT_ID.test(defect.description ?? "")) {
        problems.push(
          `${describe(test)} has a defect ID that is not like UI-DEF-001: "${defect.description ?? ""}"`,
        );
      }
    }
  }

  const quarantined = tests.filter((t) =>
    t.annotations.some((a) => a.type === "quarantine"),
  ).length;
  if (quarantined > MAX_QUARANTINED) {
    problems.push(
      `${String(quarantined)} tests are quarantined; the cap is ${String(MAX_QUARANTINED)}. Fix or delete some first.`,
    );
  }
  return problems;
}

/** Every defect a test documents must be in the register, and every defect in the register must
 * have a test: otherwise the register and the suite drift apart. The register lists each
 * defect as a heading such as `### UI-DEF-001`. */
export function checkRegister(tests: readonly ListedTest[], register: string): string[] {
  const inRegister = new Set(
    [...register.matchAll(/^### +(UI-DEF-[0-9]{3})/gm)].map((m) => m[1] ?? ""),
  );
  const inTests = new Set(
    tests.flatMap((t) =>
      t.annotations.filter((a) => a.type === "defect").map((a) => a.description ?? ""),
    ),
  );
  const problems: string[] = [];
  for (const id of inTests) {
    if (!inRegister.has(id)) problems.push(`${id} has a test but is not in docs/defects.md`);
  }
  for (const id of inRegister) {
    if (!inTests.has(id)) problems.push(`${id} is in docs/defects.md but no test documents it`);
  }
  return problems;
}
