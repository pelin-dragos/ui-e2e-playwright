import { describe, expect, it } from "vitest";
import { checkConventions, checkRegister, type ListedTest } from "../../src/conventions.ts";
import { meta, metaForDefect, quarantined } from "../../src/meta.ts";

function listed(title: string, details: ReturnType<typeof meta>, file = "a.spec.ts"): ListedTest {
  return { title, file, tags: details.tag, annotations: details.annotation };
}

describe("checkConventions", () => {
  it("accepts a test that has a case ID, a risk and a kind", () => {
    expect(checkConventions([listed("t", meta("AUTH-001", "high", "smoke"))])).toEqual([]);
  });

  it("accepts a test that documents a defect", () => {
    const test = listed("t", metaForDefect("AUTH-009", "low", "UI-DEF-001", "regression"));
    expect(checkConventions([test])).toEqual([]);
  });

  it("flags a test with nothing", () => {
    const problems = checkConventions([
      { title: "bare", file: "a.spec.ts", tags: [], annotations: [] },
    ]);
    expect(problems).toHaveLength(3);
    expect(problems.join("\n")).toMatch(/case ID/);
    expect(problems.join("\n")).toMatch(/risk level/);
    expect(problems.join("\n")).toMatch(/tags/);
  });

  it("flags a malformed case ID", () => {
    const problems = checkConventions([listed("t", meta("auth1", "high", "smoke"))]);
    expect(problems.join("\n")).toMatch(/not like AUTH-001/);
  });

  it("flags a case ID used twice and names the first test", () => {
    const problems = checkConventions([
      listed("first", meta("AUTH-001", "high", "smoke"), "a.spec.ts"),
      listed("second", meta("AUTH-001", "low", "regression"), "b.spec.ts"),
    ]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/reuses case ID AUTH-001.*first/);
  });

  it("flags more than one case ID or risk on one test", () => {
    const base = meta("AUTH-001", "high", "smoke");
    const doubled = {
      ...base,
      annotation: [
        ...base.annotation,
        { type: "case", description: "AUTH-002" },
        { type: "risk", description: "low" },
      ],
    };
    const problems = checkConventions([listed("t", doubled)]);
    expect(problems.join("\n")).toMatch(/exactly one case ID \(found 2\)/);
    expect(problems.join("\n")).toMatch(/exactly one risk level \(found 2\)/);
  });

  it("flags an unknown risk", () => {
    const problems = checkConventions([listed("t", meta("AUTH-001", "urgent" as "high", "smoke"))]);
    expect(problems.join("\n")).toMatch(/unknown risk "urgent"/);
  });

  it("flags an unknown tag, even beside a known one", () => {
    const test = listed("t", meta("AUTH-001", "high", "smoke"));
    const problems = checkConventions([{ ...test, tags: [...test.tags, "@wip"] }]);
    expect(problems.join("\n")).toMatch(/unknown tag "@wip"/);
  });

  it("flags a defect test that is not an expected failure", () => {
    const test = listed("t", metaForDefect("AUTH-001", "high", "UI-DEF-001", "smoke"));
    const annotations = test.annotations.filter((a) => a.type !== "fail");
    expect(checkConventions([{ ...test, annotations }]).join(" ")).toMatch(
      /not an expected failure/,
    );
  });

  it("flags a malformed defect ID", () => {
    const test = listed("t", metaForDefect("AUTH-001", "high", "BUG-1", "smoke"));
    expect(checkConventions([test]).join("\n")).toMatch(/not like UI-DEF-001/);
  });

  it("flags a defect annotation without a description", () => {
    const test = listed("t", meta("AUTH-001", "high", "smoke"));
    const problems = checkConventions([
      { ...test, annotations: [...test.annotations, { type: "defect" }] },
    ]);
    expect(problems.join("\n")).toMatch(/not like UI-DEF-001: ""/);
  });
});

describe("meta", () => {
  it("turns kinds into @tags and the identity into annotations", () => {
    expect(meta("AUTH-001", "high", "smoke", "negative")).toEqual({
      tag: ["@smoke", "@negative"],
      annotation: [
        { type: "case", description: "AUTH-001" },
        { type: "risk", description: "high" },
      ],
    });
  });
});

describe("quarantine", () => {
  const flaky = (n: number) =>
    listed(
      `t${String(n)}`,
      quarantined(
        meta(`AUTH-00${String(n)}`, "low", "regression"),
        "FLAKY-001",
        "fails one run in ten",
      ),
    );

  it("accepts a quarantined test with an issue and a reason", () => {
    expect(checkConventions([flaky(1)])).toEqual([]);
  });

  it("flags a note that has no issue ID or no real reason", () => {
    const test = flaky(1);
    const annotations = test.annotations.map((a) =>
      a.type === "quarantine" ? { ...a, description: "later" } : a,
    );
    expect(checkConventions([{ ...test, annotations }]).join(" ")).toMatch(/quarantine note/);
  });

  it("flags the tag without the note, and the note without the tag", () => {
    const test = flaky(1);
    const noNote = {
      ...test,
      annotations: test.annotations.filter((a) => a.type !== "quarantine"),
    };
    const noTag = { ...test, tags: test.tags.filter((t) => t !== "@quarantine") };
    expect(checkConventions([noNote]).join(" ")).toMatch(
      /both the @quarantine tag and a quarantine note/,
    );
    expect(checkConventions([noTag]).join(" ")).toMatch(
      /both the @quarantine tag and a quarantine note/,
    );
  });

  it("stops at the cap", () => {
    expect(checkConventions([flaky(1), flaky(2), flaky(3)])).toEqual([]);
    expect(checkConventions([flaky(1), flaky(2), flaky(3), flaky(4)]).join(" ")).toMatch(
      /cap is 3/,
    );
  });
});

describe("checkRegister", () => {
  const test = listed("t", metaForDefect("DEF-001", "low", "UI-DEF-001", "regression"));
  const register = ["# Defects", "", "### UI-DEF-001 First", "", "text"].join(
    String.fromCharCode(10),
  );

  it("accepts a register and a suite that list the same defects", () => {
    expect(checkRegister([test], register)).toEqual([]);
  });

  it("flags a defect with a test but no register entry", () => {
    expect(checkRegister([test], "# Defects").join(" ")).toMatch(
      /UI-DEF-001 has a test but is not in docs\/defects.md/,
    );
  });

  it("flags a register entry that no test documents", () => {
    expect(checkRegister([], register).join(" ")).toMatch(/no test documents it/);
  });
});
