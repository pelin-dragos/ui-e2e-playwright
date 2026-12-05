/* A bearer token that renews itself.

   Toolshop tokens last five minutes, and a worker can run for longer than that, so a token
   fetched once at the start would expire in the middle of a run and every later call would
   fail with a 401 that has nothing to do with what is being tested.

   The source logs in on first use, keeps the token, and logs in again shortly before it
   expires. Several callers asking at the same moment share one login. It never retries a
   rejected token: a 401 is a result, not something to hide by trying again. */

export interface IssuedToken {
  readonly accessToken: string;
  readonly expiresInSeconds: number;
}

export class TokenSource {
  private current: { token: string; expiresAtMs: number } | undefined;
  private pending: Promise<string> | undefined;

  constructor(
    private readonly login: () => Promise<IssuedToken>,
    private readonly now: () => number = Date.now,
    /** Renew this long before the token expires, so a request in flight does not outlive it. */
    private readonly renewBeforeMs: number = 30_000,
  ) {}

  async get(): Promise<string> {
    if (this.current && this.now() < this.current.expiresAtMs - this.renewBeforeMs) {
      return this.current.token;
    }
    // One login for everyone who asks while it is running.
    this.pending ??= this.renew().finally(() => {
      this.pending = undefined;
    });
    return this.pending;
  }

  private async renew(): Promise<string> {
    const issued = await this.login();
    this.current = {
      token: issued.accessToken,
      expiresAtMs: this.now() + issued.expiresInSeconds * 1000,
    };
    return issued.accessToken;
  }
}
