import { describe, expect, it, vi } from "vitest";
import { ApiClient, type HttpContextLike } from "../../src/api/client.ts";
import { deleteCustomer, login, registerCustomer } from "../../src/api/users.ts";
import { buildRegistration } from "../../src/data/factories.ts";

function fakeContext(status: number, body: string) {
  const fetch = vi.fn<HttpContextLike["fetch"]>(async () => ({
    status: () => status,
    text: async () => body,
  }));
  return { context: { fetch } satisfies HttpContextLike, fetch };
}

describe("login", () => {
  it("returns the token and its lifetime", async () => {
    const { context, fetch } = fakeContext(200, '{"access_token":"abc","expires_in":300}');
    expect(await login(context, "a@b.test", "pw")).toEqual({
      accessToken: "abc",
      expiresInSeconds: 300,
    });
    expect(fetch.mock.calls[0]?.[0]).toBe("/users/login");
  });

  it("raises without leaking the password when the login is refused", async () => {
    const { context } = fakeContext(401, '{"error":"Unauthorized","password":"pw-secret"}');
    const failure = await login(context, "a@b.test", "pw-secret").catch((e: unknown) => e);
    expect((failure as Error).message).toContain("answered 401");
    expect((failure as Error).message).not.toContain("pw-secret");
  });
});

describe("registerCustomer", () => {
  it("returns the customer with the credentials it was created with", async () => {
    const { context } = fakeContext(201, '{"id":"01ABC"}');
    const registration = buildRegistration({ first_name: "Ada", last_name: "Lovelace" });
    const customer = await registerCustomer(new ApiClient(context), registration);
    expect(customer).toEqual({
      id: "01ABC",
      email: registration.email,
      password: registration.password,
      firstName: "Ada",
      lastName: "Lovelace",
    });
  });

  it("raises when the API refuses the registration", async () => {
    const { context } = fakeContext(422, '{"email":["taken"]}');
    await expect(registerCustomer(new ApiClient(context), buildRegistration())).rejects.toThrow(
      /expected 201/,
    );
  });
});

describe("deleteCustomer", () => {
  it("deletes by id and expects 204", async () => {
    const { context, fetch } = fakeContext(204, "");
    await deleteCustomer(new ApiClient(context), "01ABC");
    expect(fetch.mock.calls[0]?.[0]).toBe("/users/01ABC");
    expect(fetch.mock.calls[0]?.[1].method).toBe("DELETE");
  });

  it("raises when the customer could not be deleted", async () => {
    const { context } = fakeContext(403, "{}");
    await expect(deleteCustomer(new ApiClient(context), "01ABC")).rejects.toThrow(/expected 204/);
  });
});
