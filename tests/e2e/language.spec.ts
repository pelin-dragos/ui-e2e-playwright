import { expect, test } from "../../src/fixtures.ts";
import { meta } from "../../src/meta.ts";

/* The word for "Home" in each language, as written in the application's own translation files
   (`assets/i18n/<code>.json`, key `header.menu.home`). Dutch is left out because its word is
   the same as the English one, so it would prove nothing. */
const LANGUAGES = [
  { id: "LNG-001", code: "de", home: "Start" },
  { id: "LNG-002", code: "fr", home: "Accueil" },
  { id: "LNG-003", code: "es", home: "Inicio" },
  { id: "LNG-004", code: "tr", home: "Anasayfa" },
] as const;

test.describe("language", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("nav-home")).toHaveText("Home");
  });

  for (const { id, code, home } of LANGUAGES) {
    test(
      `choosing ${code} translates the menu`,
      meta(id, "low", "regression"),
      async ({ page }) => {
        await page.getByTestId("language-select").click();
        await page.getByTestId(`lang-${code}`).click();

        await expect(page.getByTestId("nav-home")).toHaveText(home);
      },
    );
  }

  test(
    "the chosen language is kept after a reload",
    meta("LNG-005", "low", "regression"),
    async ({ page }) => {
      await page.getByTestId("language-select").click();
      await page.getByTestId("lang-fr").click();
      await expect(page.getByTestId("nav-home")).toHaveText("Accueil");

      await page.reload();

      await expect(page.getByTestId("nav-home")).toHaveText("Accueil");
    },
  );
});
