import type { Locator, Page } from "@playwright/test";

export class ProductDetail {
  readonly name: Locator;
  readonly unitPrice: Locator;
  readonly quantity: Locator;
  readonly addToCart: Locator;

  constructor(private readonly page: Page) {
    this.name = page.getByTestId("product-name");
    this.unitPrice = page.getByTestId("unit-price");
    this.quantity = page.getByTestId("quantity");
    this.addToCart = page.getByTestId("add-to-cart");
  }

  /* Adding takes two calls: one creates the cart, a second puts the product in it. The wait is
     for the second, `POST /carts/<id>`, because the first alone leaves the cart empty. */
  /** Adds to the cart and waits until the application has stored it, so the next step sees it. */
  async add(): Promise<void> {
    const stored = this.page.waitForResponse(
      (r) =>
        /\/carts\/[^/]+$/.test(new URL(r.url()).pathname) &&
        r.request().method() === "POST" &&
        r.ok(),
    );
    await this.addToCart.click();
    await stored;
  }

  async open(productId: string): Promise<void> {
    await this.page.goto(`/product/${productId}`);
  }
}
