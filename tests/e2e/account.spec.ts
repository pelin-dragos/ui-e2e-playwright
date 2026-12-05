import { deleteCustomerByEmail } from "../../src/api/users.ts";
import { buildPassword } from "../../src/data/factories.ts";
import { expect, test } from "../../src/fixtures.ts";
import { meta } from "../../src/meta.ts";

test.describe("registering", () => {
  test(
    "a visitor registers through the form and can then sign in",
    meta("ACC-001", "high", "smoke"),
    async ({ page, registerForm, loginForm, header, admin, cleanup }) => {
      const email = `qa.ui.${crypto.randomUUID().replaceAll("-", "").slice(0, 10)}@example.test`;
      const password = buildPassword();
      cleanup.add(() => deleteCustomerByEmail(admin, email));

      await registerForm.open();
      await registerForm.fill({
        firstName: "Grace",
        lastName: "Hopper",
        dob: "1990-05-05",
        street: "1 Test Street",
        postalCode: "1234AB",
        city: "Testville",
        state: "TS",
        country: "NL",
        phone: "0612345678",
        email,
        password,
      });
      await registerForm.submit.click();

      await expect(page).toHaveURL(/\/auth\/login/);
      await loginForm.signIn(email, password);
      await expect(header.userMenu).toContainText("Grace");
    },
  );

  test(
    "sending an empty registration names the missing fields",
    meta("ACC-002", "medium", "negative"),
    async ({ page, registerForm }) => {
      await registerForm.open();
      await registerForm.submit.click();

      for (const field of ["first-name", "last-name", "dob", "email", "password"] as const) {
        await expect(registerForm.error(field)).toBeVisible();
      }
      await expect(page).toHaveURL(/\/auth\/register/);
    },
  );
});
