/* Masking of secrets before anything is written to a log, an error message or a report
   attachment. A test report is public; a token or a password in it would be a leak, even for
   a disposable stack, and it would teach the habit. */

export const MASK = "***";

const SECRET_KEYS = new Set([
  "password",
  "current_password",
  "new_password",
  "new_password_confirmation",
  "access_token",
  "token",
  "authorization",
]);

// A JSON Web Token: three base64url parts, the first two starting with `eyJ` (`{"`).
const JWT = /eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/g;
const BEARER = /(bearer\s+)[^\s"']+/gi;
const JSON_SECRET =
  /("(?:password|current_password|new_password|new_password_confirmation|access_token|token)"\s*:\s*)"[^"]*"/gi;

/** Masks secrets in free text: a log line, an error body, a header dump. */
export function maskText(text: string): string {
  return text.replace(JSON_SECRET, `$1"${MASK}"`).replace(BEARER, `$1${MASK}`).replace(JWT, MASK);
}

/** Masks secrets in a parsed value, by key name, at any depth. Does not change its input. */
export function maskValue(value: unknown): unknown {
  if (typeof value === "string") return maskText(value);
  if (Array.isArray(value)) return value.map(maskValue);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [
        key,
        SECRET_KEYS.has(key.toLowerCase()) ? MASK : maskValue(inner),
      ]),
    );
  }
  return value;
}
