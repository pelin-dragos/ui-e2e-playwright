import type { Locator, Page } from "@playwright/test";

export interface NewAccount {
  firstName: string;
  lastName: string;
  dob: string;
  street: string;
  postalCode: string;
  city: string;
  state: string;
  country: string;
  phone: string;
  email: string;
  password: string;
}

export class RegisterForm {
  readonly submit: Locator;

  constructor(private readonly page: Page) {
    this.submit = page.getByTestId("register-submit");
  }

  async open(): Promise<void> {
    await this.page.goto("/auth/register");
  }

  error(field: "first-name" | "last-name" | "dob" | "email" | "password"): Locator {
    return this.page.getByTestId(`${field}-error`);
  }

  async fill(account: NewAccount): Promise<void> {
    const id = (name: string): Locator => this.page.getByTestId(name);
    await id("first-name").fill(account.firstName);
    await id("last-name").fill(account.lastName);
    await id("dob").fill(account.dob);
    await id("street").fill(account.street);
    await id("postal_code").fill(account.postalCode);
    await id("city").fill(account.city);
    await id("state").fill(account.state);
    await id("country").selectOption(account.country);
    await id("phone").fill(account.phone);
    await id("email").fill(account.email);
    await id("password").fill(account.password);
  }
}
