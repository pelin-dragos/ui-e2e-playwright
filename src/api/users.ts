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

/** Deletes a customer. Only an administrator may; the API answers 204. */
export async function deleteCustomer(admin: ApiClient, id: string): Promise<void> {
  await admin.expect("DELETE", `/users/${id}`, [204]);
}
