import type { Locator, Page } from "@playwright/test";

/* Step 1 of the checkout: the cart lines and the total. */
export class Cart {
  readonly titles: Locator;
  readonly quantities: Locator;
  readonly linePrices: Locator;
  readonly total: Locator;
  readonly proceed: Locator;

  constructor(private readonly page: Page) {
    this.titles = page.getByTestId("product-title");
    this.quantities = page.getByTestId("product-quantity");
    this.linePrices = page.getByTestId("line-price");
    this.total = page.getByTestId("cart-total");
    this.proceed = page.getByTestId("proceed-1");
  }

  async open(): Promise<void> {
    await this.page.goto("/checkout");
  }

  /** Types a quantity and leaves the field, which is what makes the application recalculate. */
  async setQuantity(quantity: number): Promise<void> {
    await this.quantities.first().fill(String(quantity));
    await this.quantities.first().blur();
  }
}
