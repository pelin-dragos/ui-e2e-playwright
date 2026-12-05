import { expect, test } from "../../src/fixtures.ts";
import { meta } from "../../src/meta.ts";

test.describe("signing in and out", () => {
  test(
    "a customer signs in through the form and sees their name in the header",
    meta("AUTH-001", "high", "smoke"),
    async ({ page, loginForm, header, customer }) => {
      await loginForm.open();
      await loginForm.signIn(customer.email, customer.password);

      await expect(page).toHaveURL(/\/account$/);
      await expect(header.userMenu).toContainText(customer.firstName);
      await expect(header.signIn).toBeHidden();
    },
  );

  test(
    "a customer who is already signed in is recognised without the form",
    meta("AUTH-002", "medium", "regression"),
    async ({ signedInPage, header, customer }) => {
      await signedInPage.goto("/");

      await expect(header.userMenu).toContainText(customer.firstName);
      await expect(header.signIn).toBeHidden();
    },
  );

  test(
    "a wrong password is refused and the visitor stays signed out",
    meta("AUTH-003", "high", "negative"),
    async ({ page, loginForm, header, customer }) => {
      await loginForm.open();
      await loginForm.signIn(customer.email, "not-the-password");

      await expect(loginForm.error).toBeVisible();
      await expect(page).toHaveURL(/\/auth\/login$/);
      await expect(header.userMenu).toBeHidden();
    },
  );

  test(
    "signing out returns the header to its signed-out state",
    meta("AUTH-004", "medium", "regression"),
    async ({ signedInPage, header }) => {
      await signedInPage.goto("/");
      await expect(header.userMenu).toBeVisible();

      await header.signOutNow();

      await expect(header.signIn).toBeVisible();
      await expect(header.userMenu).toBeHidden();

      // A reload must not bring the session back.
      await signedInPage.reload();
      await expect(header.signIn).toBeVisible();
    },
  );
});
