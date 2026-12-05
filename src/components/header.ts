import type { Locator, Page } from "@playwright/test";

/* The navigation bar at the top of every page. A component, not a page: it is the same
   everywhere, so it is written once and handed to any test that needs it. */
export class Header {
  /** The "Sign in" link, shown only to a visitor. */
  readonly signIn: Locator;
  /** The customer's name, which opens the account menu. Shown only when signed in. */
  readonly userMenu: Locator;
  readonly signOut: Locator;
  /** The number on the cart icon. */
  readonly cartQuantity: Locator;

  constructor(page: Page) {
    this.signIn = page.getByTestId("nav-sign-in");
    this.userMenu = page.getByTestId("nav-menu");
    this.signOut = page.getByTestId("nav-sign-out");
    this.cartQuantity = page.getByTestId("cart-quantity");
  }

  async signOutNow(): Promise<void> {
    await this.userMenu.click();
    await this.signOut.click();
  }
}
