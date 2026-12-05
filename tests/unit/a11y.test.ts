import { describe, expect, it } from "vitest";
import { compareWithKnown, type KnownViolations } from "../../src/a11y.ts";

const known: KnownViolations = {
  "/": [
    { rule: "list", defect: "UI-DEF-005" },
    { rule: "button-name", defect: "UI-DEF-002" },
  ],
};

describe("compareWithKnown", () => {
  it("reports nothing when the page violates exactly the listed rules", () => {
    expect(compareWithKnown("/", ["button-name", "list"], known)).toEqual({
      added: [],
      resolved: [],
    });
  });

  it("reports a rule that is not on the list as added", () => {
    expect(compareWithKnown("/", ["list", "button-name", "color-contrast"], known).added).toEqual([
      "color-contrast",
    ]);
  });

  it("reports a listed rule that is no longer violated as resolved", () => {
    expect(compareWithKnown("/", ["list"], known).resolved).toEqual(["button-name"]);
  });

  it("treats a page with no entry as having no known violations", () => {
    expect(compareWithKnown("/new", ["list"], known)).toEqual({ added: ["list"], resolved: [] });
  });

  it("counts a rule once however many elements break it", () => {
    expect(compareWithKnown("/", ["list", "list", "button-name"], known).added).toEqual([]);
  });
});
