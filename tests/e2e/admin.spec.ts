import { deleteBrandBySlug } from "../../src/api/brands.ts";
import { expect, test } from "../../src/fixtures.ts";
import { meta } from "../../src/meta.ts";

test.describe("administration", () => {
  test(
    "an administrator adds a brand and finds it in the list",
    meta("ADM-001", "medium", "regression"),
    async ({ adminPage, adminBrands, admin, cleanup }) => {
      const slug = `qa-brand-${crypto.randomUUID().slice(0, 8)}`;
      cleanup.add(() => deleteBrandBySlug(admin, slug));

      await adminBrands.add(`QA Brand ${slug}`, slug);
      await expect(adminBrands.saved).toBeVisible();

      await adminBrands.openList();
      await expect(adminPage.getByRole("cell", { name: slug, exact: true })).toBeVisible();
    },
  );

  test(
    "a customer who opens the administration area is not let in",
    meta("ADM-002", "high", "negative"),
    async ({ signedInPage, adminBrands }) => {
      await adminBrands.openList();

      await expect(signedInPage).not.toHaveURL(/\/admin\/brands/);
    },
  );
});
