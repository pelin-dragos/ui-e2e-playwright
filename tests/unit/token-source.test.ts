import { describe, expect, it, vi } from "vitest";
import { TokenSource } from "../../src/api/token-source.ts";

function setup(expiresInSeconds = 300) {
  let clock = 0;
  let issued = 0;
  const login = vi.fn(async () => {
    issued += 1;
    return { accessToken: `token-${String(issued)}`, expiresInSeconds };
  });
  const source = new TokenSource(login, () => clock);
  return {
    source,
    login,
    advance: (ms: number) => {
      clock += ms;
    },
  };
}

describe("TokenSource", () => {
  it("logs in on first use and reuses the token", async () => {
    const { source, login } = setup();
    expect(await source.get()).toBe("token-1");
    expect(await source.get()).toBe("token-1");
    expect(login).toHaveBeenCalledTimes(1);
  });

  it("renews shortly before the token expires", async () => {
    const { source, login, advance } = setup(300);
    await source.get();
    advance(269_000); // 31 s left: still valid
    expect(await source.get()).toBe("token-1");
    advance(1_001); // under 30 s left: renew
    expect(await source.get()).toBe("token-2");
    expect(login).toHaveBeenCalledTimes(2);
  });

  it("shares one login between callers that ask at the same time", async () => {
    const { source, login } = setup();
    const tokens = await Promise.all([source.get(), source.get(), source.get()]);
    expect(tokens).toEqual(["token-1", "token-1", "token-1"]);
    expect(login).toHaveBeenCalledTimes(1);
  });

  it("can log in again after a login failed", async () => {
    let calls = 0;
    const source = new TokenSource(async () => {
      calls += 1;
      if (calls === 1) throw new Error("down");
      return { accessToken: "ok", expiresInSeconds: 300 };
    });
    await expect(source.get()).rejects.toThrow("down");
    expect(await source.get()).toBe("ok");
  });
});
