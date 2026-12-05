import type { Locator, Page } from "@playwright/test";

export class ContactForm {
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly email: Locator;
  readonly subject: Locator;
  readonly message: Locator;
  readonly submit: Locator;
  /** The green notice after a successful send. The application gives it no test id. */
  readonly sent: Locator;

  constructor(private readonly page: Page) {
    this.firstName = page.getByTestId("first-name");
    this.lastName = page.getByTestId("last-name");
    this.email = page.getByTestId("email");
    this.subject = page.getByTestId("subject");
    this.message = page.getByTestId("message");
    this.submit = page.getByTestId("contact-submit");
    this.sent = page.locator(".alert-success");
  }

  async open(): Promise<void> {
    await this.page.goto("/contact");
  }

  error(field: "first-name" | "last-name" | "email" | "subject" | "message"): Locator {
    return this.page.getByTestId(`${field}-error`);
  }
}
