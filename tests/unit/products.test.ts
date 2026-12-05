import { describe, expect, it } from "vitest";
import { ApiClient, type HttpContextLike } from "../../src/api/client.ts";
import { firstBuyableProduct } from "../../src/api/products.ts";

function contextWith(data: unknown[]): HttpContextLike {
  return {
    fetch: async () => ({ status: () => 200, text: async () => JSON.stringify({ data }) }),
  };
}

const item = (id: string, over: object = {}) => ({
  id,
  name: `n${id}`,
  price: 10,
  in_stock: true,
  is_rental: false,
  ...over,
});

describe("firstBuyableProduct", () => {
  it("skips products that are out of stock or rentals", async () => {
    const context = contextWith([
      item("1", { in_stock: false }),
      item("2", { is_rental: true }),
      item("3"),
    ]);
    expect(await firstBuyableProduct(new ApiClient(context))).toEqual({
      id: "3",
      name: "n3",
      price: 10,
    });
  });

  it("says so when nothing can be bought", async () => {
    await expect(firstBuyableProduct(new ApiClient(contextWith([])))).rejects.toThrow(
      /test data is missing/,
    );
  });
});
