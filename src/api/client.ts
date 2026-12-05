/* A thin client for the Toolshop API, used to prepare and clean up test data.

   UI tests create their data through the API: it is faster than clicking through forms, and the
   UI is then used only for what the test is about. This client is not a place to test the API
   (that is another project): it asserts the status it relies on, and raises with a clear
   message when a precondition fails, so a broken setup is never mistaken for a failed test. */

import { maskText } from "../redact.ts";
import type { TokenSource } from "./token-source.ts";

/* The part of Playwright's APIResponse and APIRequestContext that this client uses. Declared
   here so the client can be unit tested with a fake, and so it does not depend on a browser. */
export interface HttpResponseLike {
  status(): number;
  text(): Promise<string>;
}

export interface HttpContextLike {
  fetch(
    url: string,
    options: { method: string; headers?: Record<string, string>; data?: unknown },
  ): Promise<HttpResponseLike>;
}

export class UnexpectedResponseError extends Error {
  constructor(
    readonly method: string,
    readonly path: string,
    readonly status: number,
    expected: readonly number[],
    body: string,
  ) {
    super(
      `${method} ${path} answered ${String(status)}, expected ${expected.join(" or ")}. ` +
        `Body: ${maskText(body).slice(0, 500)}`,
    );
    this.name = "UnexpectedResponseError";
  }
}

export interface ApiResponse {
  readonly status: number;
  readonly body: string;
  // The caller states the shape it expects; it is a cast, as with `Response.json()`.
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters
  json<T>(): T;
}

export class ApiClient {
  constructor(
    private readonly context: HttpContextLike,
    private readonly tokens?: TokenSource,
  ) {}

  async request(method: string, path: string, data?: unknown): Promise<ApiResponse> {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (this.tokens) headers["Authorization"] = `Bearer ${await this.tokens.get()}`;
    const response = await this.context.fetch(path, {
      method,
      headers,
      ...(data === undefined ? {} : { data }),
    });
    const body = await response.text();
    return {
      status: response.status(),
      body,
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters
      json: <T>() => JSON.parse(body) as T,
    };
  }

  /** Sends the request and insists on one of `expected`, otherwise raises. */
  async expect(
    method: string,
    path: string,
    expected: readonly number[],
    data?: unknown,
  ): Promise<ApiResponse> {
    const response = await this.request(method, path, data);
    if (!expected.includes(response.status)) {
      throw new UnexpectedResponseError(method, path, response.status, expected, response.body);
    }
    return response;
  }
}
