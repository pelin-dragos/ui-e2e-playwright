/* Brands, for the administration tests: they create a brand through the form and remove it here. */

import type { ApiClient } from "./client.ts";

/** Deletes the brand with this slug. Does nothing when there is none. */
export async function deleteBrandBySlug(admin: ApiClient, slug: string): Promise<void> {
  const brands = (await admin.expect("GET", "/brands", [200])).json<
    { id: string; slug: string }[]
  >();
  const brand = brands.find((b) => b.slug === slug);
  if (brand) await admin.expect("DELETE", `/brands/${brand.id}`, [204]);
}
