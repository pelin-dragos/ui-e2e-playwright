/* Read-only access to the catalogue, so a test can choose its product instead of assuming one. */

import type { ApiClient } from "./client.ts";

export interface Product {
  readonly id: string;
  readonly name: string;
  /** The listed unit price in dollars. */
  readonly price: number;
}

interface ProductBody {
  id: string;
  name: string;
  price: number;
  in_stock: boolean;
  is_rental: boolean;
}

/** The first product on the first page that can be bought: in stock and not a rental. */
export async function firstBuyableProduct(api: ApiClient): Promise<Product> {
  const page = (await api.expect("GET", "/products?page=1", [200])).json<{ data: ProductBody[] }>();
  const found = page.data.find((p) => p.in_stock && !p.is_rental);
  if (!found) throw new Error("No product in stock on the first page: the test data is missing.");
  return { id: found.id, name: found.name, price: found.price };
}
