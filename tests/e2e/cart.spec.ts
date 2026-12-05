import { expect, test } from "../../src/fixtures.ts";
import { meta } from "../../src/meta.ts";

test.describe("the cart", () => {
  test(
    "adding a product puts it in the cart and updates the cart count",
    meta("CART-001", "high", "smoke"),
    async ({ productDetail, header, cart, product }) => {
      await productDetail.open(product.id);
      await productDetail.add();
      await expect(header.cartQuantity).toHaveText("1");

      await cart.open();

      await expect(cart.titles).toHaveCount(1);
      await expect(cart.titles.first()).toContainText(product.name);
      await expect(cart.total).toContainText(product.price.toFixed(2));
    },
  );

  test(
    "changing the quantity recalculates the line and the total",
    meta("CART-002", "high", "regression"),
    async ({ productDetail, cart, product }) => {
      await productDetail.open(product.id);
      await productDetail.add();
      await cart.open();

      await cart.setQuantity(3);

      const expected = (product.price * 3).toFixed(2);
      await expect(cart.linePrices.first()).toContainText(expected);
      await expect(cart.total).toContainText(expected);
    },
  );
});
