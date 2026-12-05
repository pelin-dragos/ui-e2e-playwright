/* User operations that prepare and clean up test data. */

import type { ApiClient, HttpContextLike } from "./client.ts";
import type { IssuedToken } from "./token-source.ts";
import { maskText } from "../redact.ts";
import type { Registration } from "../data/factories.ts";

export interface Customer {
  readonly id: string;
  readonly email: string;
  readonly password: string;
  readonly firstName: string;
  readonly lastName: string;
}

interface LoginBody {
  access_token: string;
  expires_in: number;
}

interface RegisteredBody {
  id: string;
}

/** Logs in and returns the token. Takes the raw context: it is also what feeds a TokenSource. */
export async function login(
  context: HttpContextLike,
  email: string,
  password: string,
): Promise<IssuedToken> {
  const response = await context.fetch("/users/login", {
    method: "POST",
    headers: { Accept: "application/json" },
    data: { email, password },
  });
  const body = await response.text();
  if (response.status() !== 200) {
    throw new Error(
      `Login for ${email} answered ${String(response.status())}, expected 200. ` +
        `Body: ${maskText(body).slice(0, 300)}`,
    );
  }
  const parsed = JSON.parse(body) as LoginBody;
  return { accessToken: parsed.access_token, expiresInSeconds: parsed.expires_in };
}

/** Registers a customer and insists on 201. */
export async function registerCustomer(
  client: ApiClient,
  registration: Registration,
): Promise<Customer> {
  const response = await client.expect("POST", "/users/register", [201], registration);
  return {
    id: response.json<RegisteredBody>().id,
    email: registration.email,
    password: registration.password,
    firstName: registration.first_name,
    lastName: registration.last_name,
  };
}

/** Deletes a customer. Only an administrator may; the API answers 204.
 *
 * A customer who has placed an order cannot be deleted through the API (409, and invoices have
 * no delete route). That is not a failed cleanup: it returns `false`, and the leftover goes away
 * with the disposable stack (`npm run stack:reset`). Any other answer raises. */
export async function deleteCustomer(admin: ApiClient, id: string): Promise<boolean> {
  const response = await admin.expect("DELETE", `/users/${id}`, [204, 409]);
  return response.status === 204;
}

/** Deletes the customer with this e-mail, for accounts the application created through its own form. Does nothing when there is none. */
export async function deleteCustomerByEmail(admin: ApiClient, email: string): Promise<void> {
  const found = (
    await admin.expect("GET", `/users/search?q=${encodeURIComponent(email)}`, [200])
  ).json<{ data: { id: string; email: string }[] }>();
  const user = found.data.find((u) => u.email === email);
  if (user) await deleteCustomer(admin, user.id);
}
