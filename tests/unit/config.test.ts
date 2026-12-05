import { describe, expect, it } from "vitest";
import { loadSettings } from "../../src/config.ts";

describe("loadSettings", () => {
  it("uses the local stack when nothing is set", () => {
    const settings = loadSettings({});
    expect(settings.uiUrl).toBe("http://localhost:4200");
    expect(settings.apiUrl).toBe("http://localhost:8091");
  });

  it("takes values from the environment and strips trailing slashes", () => {
    const settings = loadSettings({
      TOOLSHOP_UI_URL: "https://ui.example.test//",
      TOOLSHOP_API_URL: "https://api.example.test/",
      TOOLSHOP_ADMIN_EMAIL: "a@example.test",
      TOOLSHOP_ADMIN_PASSWORD: "secret",
    });
    expect(settings).toEqual({
      uiUrl: "https://ui.example.test",
      apiUrl: "https://api.example.test",
      adminEmail: "a@example.test",
      adminPassword: "secret",
    });
  });

  it("rejects an empty value instead of falling back silently", () => {
    expect(() => loadSettings({ TOOLSHOP_UI_URL: "" })).toThrow(/TOOLSHOP_UI_URL is set but empty/);
  });

  it("rejects a value that is not a URL", () => {
    expect(() => loadSettings({ TOOLSHOP_API_URL: "not a url" })).toThrow(/not a valid URL/);
  });

  it("rejects a URL that is not http or https", () => {
    expect(() => loadSettings({ TOOLSHOP_API_URL: "ftp://example.test" })).toThrow(/http or https/);
  });
});
