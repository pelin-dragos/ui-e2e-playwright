/* The fixtures every test imports instead of `@playwright/test`.

   A fixture is setup and cleanup written once and handed to the tests that ask for it by name.
   The rule behind these: a test owns its data. It never signs in as a shared account and never
   depends on what another test left behind, so tests can run in parallel and in any order.

     settings        worker   the configuration, read once
     admin           worker   an API client that signs in as the administrator, for cleanup
     api             test     an anonymous API client
     customer        test     a new customer, deleted afterwards even when the test fails
     product         test     a product that can be bought, chosen from the catalogue
     header, loginForm, productGrid, catalogue, productDetail, cart, checkout, contactForm
                     test     the page components
     signedInPage    test     the page, already signed in as `customer`, without using the form
     adminPage       test     the page, already signed in as the administrator
     cleanup         test     undo steps for data the test creates through the UI */

import {
  test as base,
  request as playwrightRequest,
  type BrowserContext,
  type Page,
} from "@playwright/test";
import { ApiClient } from "./api/client.ts";
import { TokenSource } from "./api/token-source.ts";
import { deleteCustomer, login, registerCustomer, type Customer } from "./api/users.ts";
import { Cart } from "./components/cart.ts";
import { Catalogue } from "./components/catalogue.ts";
import { CheckoutSteps } from "./components/checkout-steps.ts";
import { ContactForm } from "./components/contact-form.ts";
import { AdminBrands } from "./components/admin-brands.ts";
import { RegisterForm } from "./components/register-form.ts";
import { Header } from "./components/header.ts";
import { LoginForm } from "./components/login-form.ts";
import { ProductDetail } from "./components/product-detail.ts";
import { ProductGrid } from "./components/product-grid.ts";
import { firstBuyableProduct, type Product } from "./api/products.ts";
import { loadSettings, type Settings } from "./config.ts";
import { buildRegistration } from "./data/factories.ts";

/* The key under which the Angular app keeps the token in the browser's local storage
   (token-storage.service.ts upstream). Putting it there is what "signed in" means to the UI. */
const TOKEN_KEY = "auth-token";

/** Things to undo after the test, last registered first, run even when the test fails. */
export interface Cleanup {
  add(undo: () => Promise<void>): void;
}

interface TestFixtures {
  api: ApiClient;
  product: Product;
  customer: Customer;
  cart: Cart;
  cleanup: Cleanup;
  adminBrands: AdminBrands;
  registerForm: RegisterForm;
  adminPage: Page;
  catalogue: Catalogue;
  checkout: CheckoutSteps;
  contactForm: ContactForm;
  productDetail: ProductDetail;
  header: Header;
  loginForm: LoginForm;
  productGrid: ProductGrid;
  signedInPage: Page;
}

interface WorkerFixtures {
  settings: Settings;
  admin: ApiClient;
}

/* Makes every page of this tab start signed in, by placing a token where the application keeps
   it. The marker in session storage makes it seed the token once per tab: after a sign-out, a
   reload must stay signed out instead of being signed in again by this script. */
async function signInWithToken(
  context: BrowserContext,
  settings: Settings,
  email: string,
  password: string,
): Promise<void> {
  const apiContext = await playwrightRequest.newContext({ baseURL: settings.apiUrl });
  const issued = await login(apiContext, email, password);
  await apiContext.dispose();
  await context.addInitScript(
    ({ key, token }) => {
      if (!window.sessionStorage.getItem("seeded")) {
        window.localStorage.setItem(key, token);
        window.sessionStorage.setItem("seeded", "1");
      }
    },
    { key: TOKEN_KEY, token: issued.accessToken },
  );
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
  // eslint-disable-next-line no-empty-pattern
  settings: [async ({}, use) => use(loadSettings()), { scope: "worker" }],

  admin: [
    async ({ settings }, use) => {
      const context = await playwrightRequest.newContext({ baseURL: settings.apiUrl });
      const tokens = new TokenSource(() =>
        login(context, settings.adminEmail, settings.adminPassword),
      );
      await use(new ApiClient(context, tokens));
      await context.dispose();
    },
    { scope: "worker" },
  ],

  api: async ({ settings }, use) => {
    const context = await playwrightRequest.newContext({ baseURL: settings.apiUrl });
    await use(new ApiClient(context));
    await context.dispose();
  },

  // A product the test can buy, chosen from the catalogue instead of assumed by name.
  product: async ({ api }, use) => use(await firstBuyableProduct(api)),

  customer: async ({ api, admin }, use) => {
    const customer = await registerCustomer(api, buildRegistration());
    try {
      await use(customer);
    } finally {
      // In `finally`, so a failed test leaves no customer behind either.
      await deleteCustomer(admin, customer.id);
    }
  },

  // eslint-disable-next-line no-empty-pattern
  cleanup: async ({}, use) => {
    const undo: (() => Promise<void>)[] = [];
    try {
      await use({ add: (fn) => undo.push(fn) });
    } finally {
      for (const fn of undo.reverse()) await fn();
    }
  },

  header: async ({ page }, use) => use(new Header(page)),
  loginForm: async ({ page }, use) => use(new LoginForm(page)),
  productGrid: async ({ page }, use) => use(new ProductGrid(page)),
  adminBrands: async ({ page }, use) => use(new AdminBrands(page)),
  registerForm: async ({ page }, use) => use(new RegisterForm(page)),
  catalogue: async ({ page }, use) => use(new Catalogue(page)),
  productDetail: async ({ page }, use) => use(new ProductDetail(page)),
  cart: async ({ page }, use) => use(new Cart(page)),
  checkout: async ({ page }, use) => use(new CheckoutSteps(page)),
  contactForm: async ({ page }, use) => use(new ContactForm(page)),

  signedInPage: async ({ page, context, customer, settings }, use) => {
    await signInWithToken(context, settings, customer.email, customer.password);
    await use(page);
  },

  adminPage: async ({ page, context, settings }, use) => {
    await signInWithToken(context, settings, settings.adminEmail, settings.adminPassword);
    await use(page);
  },
});

export { expect } from "@playwright/test";
