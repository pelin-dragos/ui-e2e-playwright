/* Settings, read from the environment (and from `.env` locally, see playwright.config.ts).

   The defaults describe the local, disposable stack started by `npm run stack:up`. The
   administrator below is the account upstream seeds in its own database, with the credentials
   its public documentation lists; it exists only inside that stack. Nothing here is a real
   secret, and CI passes its values through the environment all the same. */

export interface Settings {
  /** Address of the Angular UI, no trailing slash. */
  readonly uiUrl: string;
  /** Address of the API, no trailing slash. */
  readonly apiUrl: string;
  readonly adminEmail: string;
  readonly adminPassword: string;
}

const DEFAULTS = {
  TOOLSHOP_UI_URL: "http://localhost:4200",
  TOOLSHOP_API_URL: "http://localhost:8091",
  TOOLSHOP_ADMIN_EMAIL: "admin@practicesoftwaretesting.com",
  TOOLSHOP_ADMIN_PASSWORD: "welcome01",
} as const;

type Name = keyof typeof DEFAULTS;

function read(env: NodeJS.ProcessEnv, name: Name): string {
  const value = env[name];
  // An empty value is almost always a mistake (`TOOLSHOP_UI_URL=` in a .env), and falling
  // back silently would point the tests at a different place than the one written down.
  if (value === "") {
    throw new Error(`${name} is set but empty. Remove it to use the default, or give it a value.`);
  }
  return value ?? DEFAULTS[name];
}

function readUrl(env: NodeJS.ProcessEnv, name: Name): string {
  const value = read(env, name);
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`${name} is not a valid URL: ${value}`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`${name} must be an http or https URL: ${value}`);
  }
  return value.replace(/\/+$/, "");
}

export function loadSettings(env: NodeJS.ProcessEnv = process.env): Settings {
  return {
    uiUrl: readUrl(env, "TOOLSHOP_UI_URL"),
    apiUrl: readUrl(env, "TOOLSHOP_API_URL"),
    adminEmail: read(env, "TOOLSHOP_ADMIN_EMAIL"),
    adminPassword: read(env, "TOOLSHOP_ADMIN_PASSWORD"),
  };
}
