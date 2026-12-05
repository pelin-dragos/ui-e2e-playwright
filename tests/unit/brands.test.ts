import { describe, expect, it, vi } from "vitest";
import { deleteBrandBySlug } from "../../src/api/brands.ts";
import { ApiClient, type HttpContextLike } from "../../src/api/client.ts";

function sequence(...answers: [number, string][]) {
  const fetch = vi.fn<HttpContextLike["fetch"]>(async () => {
    const [status, body] = answers.shift() ?? [500, ""];
    return { status: () => status, text: async () => body };
  });
  return { context: { fetch } satisfies HttpContextLike, fetch };
}

describe("deleteBrandBySlug", () => {
  it("deletes the brand with that slug", async () => {
    const { context, fetch } = sequence(
      [200, '[{"id":"1","slug":"a"},{"id":"2","slug":"b"}]'],
      [204, ""],
    );
    await deleteBrandBySlug(new ApiClient(context), "b");
    expect(fetch.mock.calls[1]?.[0]).toBe("/brands/2");
  });

  it("does nothing when there is no such brand", async () => {
    const { context, fetch } = sequence([200, "[]"]);
    await deleteBrandBySlug(new ApiClient(context), "b");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
