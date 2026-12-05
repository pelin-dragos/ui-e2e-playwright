/* The fixtures every test imports instead of `@playwright/test`.

   A fixture is setup and cleanup written once and handed to the tests that ask for it by name.
   The rule behind these: a test owns its data. It never signs in as a shared account and never
   depends on what another test left behind, so tests can run in parallel and in any order.

     settings        worker   the configuration, read once
     admin           worker   an API client that signs in as the administrator, for cleanup
     api             test     an anonymous API client
     customer        test     a new customer, deleted afterwards even when the test fails
     header, loginForm, productGrid   test   the page components
     signedInPage    test     the page, already signed in as `customer`, without using the form */

import { test as base, request as playwrightRequest, type Page } from "@playwright/test";
import { ApiClient } from "./api/client.ts";
import { TokenSource } from "./api/token-source.ts";
import { deleteCustomer, login, registerCustomer, type Customer } from "./api/users.ts";
import { Header } from "./components/header.ts";
import { LoginForm } from "./components/login-form.ts";
import { ProductGrid } from "./components/product-grid.ts";
import { loadSettings, type Settings } from "./config.ts";
import { buildRegistration } from "./data/factories.ts";

/* The key under which the Angular app keeps the token in the browser's local storage
   (token-storage.service.ts upstream). Putting it there is what "signed in" means to the UI. */
const TOKEN_KEY = "auth-token";

interface TestFixtures {
  api: ApiClient;
  customer: Customer;
  header: Header;
  loginForm: LoginForm;
  productGrid: ProductGrid;
  signedInPage: Page;
}

interface WorkerFixtures {
  settings: Settings;
  admin: ApiClient;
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

  customer: async ({ api, admin }, use) => {
    const customer = await registerCustomer(api, buildRegistration());
    try {
      await use(customer);
    } finally {
      // In `finally`, so a failed test leaves no customer behind either.
      await deleteCustomer(admin, customer.id);
    }
  },

  header: async ({ page }, use) => use(new Header(page)),
  loginForm: async ({ page }, use) => use(new LoginForm(page)),
  productGrid: async ({ page }, use) => use(new ProductGrid(page)),

  signedInPage: async ({ page, context, customer, settings }, use) => {
    const apiContext = await playwrightRequest.newContext({ baseURL: settings.apiUrl });
    const issued = await login(apiContext, customer.email, customer.password);
    await apiContext.dispose();

    // Runs before the app's own scripts on every page of this tab. The marker in session
    // storage makes it seed the token once per tab: after a sign-out, a reload must stay
    // signed out instead of being signed in again by this script.
    await context.addInitScript(
      ({ key, token }) => {
        if (!window.sessionStorage.getItem("seeded")) {
          window.localStorage.setItem(key, token);
          window.sessionStorage.setItem("seeded", "1");
        }
      },
      { key: TOKEN_KEY, token: issued.accessToken },
    );
    await use(page);
  },
});

export { expect } from "@playwright/test";
