import { describe, expect, it } from "vitest";
import type { ListedTest } from "../../src/conventions.ts";
import { meta, metaForDefect } from "../../src/meta.ts";
import { renderTestCases } from "../../src/test-cases-doc.ts";

const listed = (
  title: string,
  d: ReturnType<typeof meta>,
  file = "tests/e2e/a.spec.ts",
): ListedTest => ({
  title,
  file,
  tags: d.tag,
  annotations: d.annotation,
});

describe("renderTestCases", () => {
  const text = renderTestCases([
    listed(
      "second | with a bar",
      metaForDefect("DEF-001", "low", "UI-DEF-001", "regression"),
      "tests\\e2e\\b.spec.ts",
    ),
    listed("first", meta("AUTH-001", "high", "smoke")),
  ]);

  it("sorts by case ID and states the count", () => {
    expect(text.indexOf("AUTH-001")).toBeLessThan(text.indexOf("DEF-001"));
    expect(text).toContain("2 test cases.");
  });

  it("shows risk, kind, area and defect, and escapes a bar in a title", () => {
    expect(text).toContain("| AUTH-001 | first | high | @smoke | a |  |");
    expect(text).toContain(
      "| DEF-001 | second \\| with a bar | low | @regression | b | UI-DEF-001 |",
    );
  });
});
