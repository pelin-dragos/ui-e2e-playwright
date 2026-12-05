import js from "@eslint/js";
import playwright from "eslint-plugin-playwright";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "node_modules/",
      "playwright-report/",
      "test-results/",
      "blob-report/",
      "coverage/",
      ".toolshop/",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // Plain Node scripts (no TypeScript project): lint without type information.
    files: ["**/*.mjs"],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: {
      globals: {
        process: "readonly",
        console: "readonly",
        fetch: "readonly",
        AbortSignal: "readonly",
      },
    },
  },
  {
    // Rules that keep UI tests stable: no fixed sleeps, no focused tests, no
    // conditional logic inside a test body.
    files: ["tests/e2e/**/*.ts"],
    ...playwright.configs["flat/recommended"],
  },
  {
    // Unit-test fakes must match async interfaces without having anything to await.
    files: ["tests/unit/**/*.ts"],
    rules: { "@typescript-eslint/require-await": "off" },
  },
);
