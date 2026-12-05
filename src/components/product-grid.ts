import type { Locator, Page } from "@playwright/test";

/* The grid of product cards on the home page and on category pages. */
export class ProductGrid {
  /** Every product card. The card is a link whose test id starts with `product-`. */
  readonly cards: Locator;

  constructor(page: Page) {
    this.cards = page.locator("a[data-test^='product-']").filter({
      has: page.getByTestId("product-name"),
    });
  }

  names(card: Locator = this.cards.first()): Locator {
    return card.getByTestId("product-name");
  }

  price(card: Locator = this.cards.first()): Locator {
    return card.getByTestId("product-price");
  }
}
