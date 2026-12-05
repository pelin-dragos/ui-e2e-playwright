import { SAVED_ADDRESS } from "../../src/data/factories.ts";
import { expect, test } from "../../src/fixtures.ts";
import { meta } from "../../src/meta.ts";

test.describe("checkout", () => {
  test(
    "a signed-in customer buys a product and pays on delivery",
    meta("CHK-001", "high", "smoke"),
    async ({ signedInPage, productDetail, cart, checkout, product }) => {
      await productDetail.open(product.id);
      await productDetail.add();
      await cart.open();
      await expect(cart.titles.first()).toContainText(product.name);
      await cart.proceed.click();

      await checkout.proceedFromSignIn.click();
      await expect(checkout.street).toHaveValue(SAVED_ADDRESS.street);
      await checkout.proceedFromAddress.click();

      await checkout.paymentMethod.selectOption("cash-on-delivery");
      await checkout.finish.click();

      await expect(checkout.paymentSuccess).toBeVisible();
      await checkout.finish.click();
      await expect(checkout.confirmation).toContainText(/invoice/i);
      expect(signedInPage.url()).toContain("/checkout");
    },
  );

  test(
    "the order cannot be placed until a payment method is chosen",
    meta("CHK-002", "medium", "negative"),
    async ({ signedInPage, productDetail, cart, checkout, product }) => {
      await productDetail.open(product.id);
      await productDetail.add();
      await cart.open();
      await cart.proceed.click();
      await checkout.proceedFromSignIn.click();
      await expect(checkout.street).toHaveValue(SAVED_ADDRESS.street);
      await checkout.proceedFromAddress.click();

      await expect(checkout.finish).toBeDisabled();
      expect(signedInPage.url()).toContain("/checkout");
    },
  );
});
