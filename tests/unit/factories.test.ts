import { describe, expect, it } from "vitest";
import { buildPassword, buildRegistration } from "../../src/data/factories.ts";

describe("buildRegistration", () => {
  it("gives a different e-mail and password every time", () => {
    const a = buildRegistration();
    const b = buildRegistration();
    expect(a.email).not.toBe(b.email);
    expect(a.password).not.toBe(b.password);
  });

  it("uses the reserved .test domain", () => {
    expect(buildRegistration().email).toMatch(/^qa\.[0-9a-f]{12}@example\.test$/);
  });

  it("lets a test override a field", () => {
    expect(buildRegistration({ first_name: "Ada" }).first_name).toBe("Ada");
  });
});

describe("buildPassword", () => {
  it("meets the API policy: length, mixed case, digit, symbol", () => {
    const password = buildPassword();
    expect(password.length).toBeGreaterThanOrEqual(8);
    expect(password).toMatch(/[a-z]/);
    expect(password).toMatch(/[A-Z]/);
    expect(password).toMatch(/\d/);
    expect(password).toMatch(/[^A-Za-z0-9]/);
  });
});
