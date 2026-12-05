import { describe, expect, it, vi } from "vitest";
import { ApiClient, type HttpContextLike } from "../../src/api/client.ts";
import {
  deleteCustomer,
  deleteCustomerByEmail,
  login,
  registerCustomer,
} from "../../src/api/users.ts";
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
  it("deletes by id and reports that it did", async () => {
    const { context, fetch } = fakeContext(204, "");
    expect(await deleteCustomer(new ApiClient(context), "01ABC")).toBe(true);
    expect(fetch.mock.calls[0]?.[0]).toBe("/users/01ABC");
    expect(fetch.mock.calls[0]?.[1].method).toBe("DELETE");
  });

  it("reports false, without raising, for a customer who has orders", async () => {
    const { context } = fakeContext(
      409,
      '{"message":"Seems like this customer is used elsewhere."}',
    );
    expect(await deleteCustomer(new ApiClient(context), "01ABC")).toBe(false);
  });

  it("raises on any other answer", async () => {
    const { context } = fakeContext(403, "{}");
    await expect(deleteCustomer(new ApiClient(context), "01ABC")).rejects.toThrow(
      /expected 204 or 409/,
    );
  });
});

describe("deleteCustomerByEmail", () => {
  function sequence(...answers: [number, string][]) {
    const fetch = vi.fn<HttpContextLike["fetch"]>(async () => {
      const [status, body] = answers.shift() ?? [500, ""];
      return { status: () => status, text: async () => body };
    });
    return { context: { fetch } satisfies HttpContextLike, fetch };
  }

  it("finds the exact e-mail and deletes that customer", async () => {
    const { context, fetch } = sequence(
      [200, '{"data":[{"id":"1","email":"other@x.test"},{"id":"2","email":"a@x.test"}]}'],
      [204, ""],
    );
    await deleteCustomerByEmail(new ApiClient(context), "a@x.test");
    expect(fetch.mock.calls[1]?.[0]).toBe("/users/2");
  });

  it("does nothing when no customer has that e-mail", async () => {
    const { context, fetch } = sequence([200, '{"data":[]}']);
    await deleteCustomerByEmail(new ApiClient(context), "a@x.test");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
