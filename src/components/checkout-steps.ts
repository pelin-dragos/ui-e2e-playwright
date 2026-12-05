import type { Locator, Page } from "@playwright/test";

/* Steps 2 to 4 of the checkout, for a customer who is already signed in and has a saved address.
   The address is not typed in: the application fetches the saved one and writes it into the form,
   and a late answer can overwrite what a test typed. Using the saved address avoids that race. */
export class CheckoutSteps {
  readonly proceedFromSignIn: Locator;
  readonly proceedFromAddress: Locator;
  readonly street: Locator;
  readonly paymentMethod: Locator;
  readonly finish: Locator;
  readonly paymentSuccess: Locator;
  readonly confirmation: Locator;

  constructor(private readonly page: Page) {
    this.proceedFromSignIn = page.getByTestId("proceed-2");
    this.proceedFromAddress = page.getByTestId("proceed-3");
    this.street = page.getByTestId("street");
    this.paymentMethod = page.getByTestId("payment-method");
    this.finish = page.getByTestId("finish");
    this.paymentSuccess = page.getByTestId("payment-success-message");
    this.confirmation = page.locator("#order-confirmation");
  }
}
