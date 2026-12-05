import { expect, test } from "../../src/fixtures.ts";
import { meta } from "../../src/meta.ts";

test.describe("the contact form", () => {
  test.beforeEach(async ({ contactForm }) => {
    await contactForm.open();
  });

  test(
    "a visitor can send a message",
    meta("CON-001", "medium", "smoke"),
    async ({ contactForm }) => {
      await contactForm.firstName.fill("Ada");
      await contactForm.lastName.fill("Lovelace");
      await contactForm.email.fill("ada@example.test");
      await contactForm.subject.selectOption("customer-service");
      await contactForm.message.fill("Hello, I would like to ask about a tool. ".repeat(2));
      await contactForm.submit.click();

      await expect(contactForm.sent).toBeVisible();
    },
  );

  test(
    "sending an empty form names every missing field",
    meta("CON-002", "medium", "negative"),
    async ({ contactForm }) => {
      await contactForm.submit.click();

      for (const field of ["first-name", "last-name", "email", "subject", "message"] as const) {
        await expect(contactForm.error(field)).toBeVisible();
      }
      await expect(contactForm.sent).toBeHidden();
    },
  );
});
