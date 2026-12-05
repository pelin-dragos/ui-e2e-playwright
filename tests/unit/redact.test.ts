import { describe, expect, it } from "vitest";
import { MASK, maskText, maskValue } from "../../src/redact.ts";

const JWT = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.c2lnbmF0dXJl";

describe("maskText", () => {
  it("masks secret fields in a JSON body", () => {
    const masked = maskText('{"email":"a@b.test","password":"hunter2","access_token":"abc"}');
    expect(masked).not.toContain("hunter2");
    expect(masked).not.toContain('"abc"');
    expect(masked).toContain("a@b.test");
  });

  it("masks a bearer token", () => {
    expect(maskText("Authorization: Bearer abc.def")).toBe(`Authorization: Bearer ${MASK}`);
  });

  it("masks a bare JWT", () => {
    expect(maskText(`token was ${JWT} here`)).toBe(`token was ${MASK} here`);
  });

  it("leaves plain text alone", () => {
    expect(maskText("nothing secret")).toBe("nothing secret");
  });
});

describe("maskValue", () => {
  it("masks by key at any depth, in objects and arrays", () => {
    const input = { user: { Password: "x", name: "n" }, list: [{ token: "t" }] };
    expect(maskValue(input)).toEqual({
      user: { Password: MASK, name: "n" },
      list: [{ token: MASK }],
    });
  });

  it("does not change its input", () => {
    const input = { password: "x" };
    maskValue(input);
    expect(input.password).toBe("x");
  });

  it("masks secrets inside strings and passes other values through", () => {
    expect(maskValue(`Bearer abc`)).toBe(`Bearer ${MASK}`);
    expect(maskValue(5)).toBe(5);
    expect(maskValue(null)).toBeNull();
  });
});
