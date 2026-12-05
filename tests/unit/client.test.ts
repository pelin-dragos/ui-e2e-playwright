import { describe, expect, it, vi } from "vitest";
import { ApiClient, UnexpectedResponseError, type HttpContextLike } from "../../src/api/client.ts";
import { TokenSource } from "../../src/api/token-source.ts";

function fakeContext(status: number, body: string) {
  const fetch = vi.fn<HttpContextLike["fetch"]>(async () => ({
    status: () => status,
    text: async () => body,
  }));
  return { context: { fetch } satisfies HttpContextLike, fetch };
}

describe("ApiClient", () => {
  it("sends no Authorization header without a token source", async () => {
    const { context, fetch } = fakeContext(200, "{}");
    await new ApiClient(context).request("GET", "/brands");
    expect(fetch.mock.calls[0]?.[1].headers).toEqual({ Accept: "application/json" });
  });

  it("sends a bearer token from the token source", async () => {
    const { context, fetch } = fakeContext(200, "{}");
    const tokens = new TokenSource(async () => ({ accessToken: "abc", expiresInSeconds: 300 }));
    await new ApiClient(context, tokens).request("GET", "/users");
    expect(fetch.mock.calls[0]?.[1].headers?.["Authorization"]).toBe("Bearer abc");
  });

  it("sends the body only when there is one", async () => {
    const { context, fetch } = fakeContext(201, "{}");
    const client = new ApiClient(context);
    await client.request("POST", "/x", { a: 1 });
    await client.request("DELETE", "/x");
    expect(fetch.mock.calls[0]?.[1]).toHaveProperty("data", { a: 1 });
    expect(fetch.mock.calls[1]?.[1]).not.toHaveProperty("data");
  });

  it("returns status, body and parsed JSON", async () => {
    const { context } = fakeContext(200, '{"id":"7"}');
    const response = await new ApiClient(context).request("GET", "/x");
    expect(response.status).toBe(200);
    expect(response.json<{ id: string }>().id).toBe("7");
  });

  it("returns the response when the status is expected", async () => {
    const { context } = fakeContext(204, "");
    const response = await new ApiClient(context).expect("DELETE", "/x", [204]);
    expect(response.status).toBe(204);
  });

  it("raises with a masked body when the status is not expected", async () => {
    const { context } = fakeContext(422, '{"password":"hunter2","message":"bad"}');
    const failure = await new ApiClient(context)
      .expect("POST", "/x", [201])
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(UnexpectedResponseError);
    const message = (failure as Error).message;
    expect(message).toContain("POST /x answered 422, expected 201");
    expect(message).toContain("bad");
    expect(message).not.toContain("hunter2");
  });

  it("keeps the error body to 500 characters", async () => {
    const { context } = fakeContext(500, "x".repeat(2000));
    const failure = await new ApiClient(context)
      .expect("GET", "/x", [200])
      .catch((e: unknown) => e);
    expect((failure as Error).message.length).toBeLessThan(600);
  });
});
