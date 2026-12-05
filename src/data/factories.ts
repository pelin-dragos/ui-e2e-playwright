/* Builders for unique, valid test data. */

import { randomBytes, randomUUID } from "node:crypto";

export interface Registration {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  /** YYYY-MM-DD. The API requires an age between 18 and 75. */
  dob: string;
  address: {
    street: string;
    city: string;
    state: string;
    country: string;
    postal_code: string;
  };
}

/** The address every built customer has, so the checkout starts with a saved address. */
export const SAVED_ADDRESS = {
  street: "1 Test Street",
  city: "Testville",
  state: "TS",
  country: "NL",
  postal_code: "1234AB",
} as const;

/** A password that satisfies the API policy: 8+ characters, mixed case, a digit and a symbol. */
export function buildPassword(): string {
  // Random per customer, so no password is ever reused or written down in the repository.
  return `Qa-${randomBytes(8).toString("hex")}!Z9`;
}

/** A valid registration with a unique e-mail. Pass overrides to change fields. */
export function buildRegistration(overrides: Partial<Registration> = {}): Registration {
  return {
    first_name: "Test",
    last_name: "Customer",
    // Unique per call: tests run in parallel and must not share a customer, and an address left
    // behind by an earlier run could make a test pass for the wrong reason. `.test` is a
    // reserved domain, so no real mailbox is ever contacted.
    email: `qa.${randomUUID().replaceAll("-", "").slice(0, 12)}@example.test`,
    password: buildPassword(),
    dob: "1990-05-05",
    address: { ...SAVED_ADDRESS },
    ...overrides,
  };
}
