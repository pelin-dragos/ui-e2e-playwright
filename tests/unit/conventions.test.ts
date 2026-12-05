import { describe, expect, it } from "vitest";
import { checkConventions, type ListedTest } from "../../src/conventions.ts";
import { meta, metaForDefect } from "../../src/meta.ts";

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
