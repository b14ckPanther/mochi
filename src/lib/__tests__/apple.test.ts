import { generateKeyPairSync, verify } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import {
  appleConfig,
  clientSecret,
  looksLikeCode,
  revokeWithCode,
  type AppleConfig,
} from "../apple";

const { privateKey, publicKey } = generateKeyPairSync("ec", {
  namedCurve: "P-256",
});
const cfg: AppleConfig = {
  teamId: "TEAM123456",
  keyId: "KEY1234567",
  clientId: "dev.example.app",
  privateKey: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
};
const json = (o: unknown, ok = true) =>
  ({ ok, json: async () => o }) as unknown as Response;

describe("apple config", () => {
  it("is null until all four settings exist", () => {
    expect(appleConfig({})).toBeNull();
    expect(
      appleConfig({
        APPLE_TEAM_ID: "a",
        APPLE_KEY_ID: "b",
        APPLE_CLIENT_ID: "c",
      }),
    ).toBeNull();
  });
  it("turns a pasted one-line key back into lines", () => {
    const c = appleConfig({
      APPLE_TEAM_ID: "a",
      APPLE_KEY_ID: "b",
      APPLE_CLIENT_ID: "c",
      APPLE_PRIVATE_KEY:
        "-----BEGIN PRIVATE KEY-----\\nabc\\n-----END PRIVATE KEY-----",
    });
    expect(c?.privateKey.split("\n")).toHaveLength(3);
  });
});

describe("client secret", () => {
  it("is an ES256 JWT Apple can verify", () => {
    const jwt = clientSecret(cfg, 1_000_000);
    const [h, b, s] = jwt.split(".");
    expect(JSON.parse(Buffer.from(h, "base64url").toString())).toEqual({
      alg: "ES256",
      kid: "KEY1234567",
    });
    expect(JSON.parse(Buffer.from(b, "base64url").toString())).toEqual({
      iss: "TEAM123456",
      iat: 1_000_000,
      exp: 1_000_300,
      aud: "https://appleid.apple.com",
      sub: "dev.example.app",
    });
    const ok = verify(
      "sha256",
      Buffer.from(`${h}.${b}`),
      { key: publicKey, dsaEncoding: "ieee-p1363" },
      Buffer.from(s, "base64url"),
    );
    expect(ok).toBe(true);
  });
});

describe("revoking", () => {
  it("refuses junk before calling Apple", () => {
    expect(looksLikeCode("c1a2b3.0.mrsxz.ABCdef_-")).toBe(true);
    expect(looksLikeCode("short")).toBe(false);
    expect(looksLikeCode("has spaces in it here")).toBe(false);
    expect(looksLikeCode(42)).toBe(false);
  });
  it("swaps the code, then revokes the refresh token", async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(json({ refresh_token: "r1", access_token: "a1" }))
      .mockResolvedValueOnce(json({}));
    expect(await revokeWithCode("code-1234567", cfg, f)).toEqual({ ok: true });
    expect(f.mock.calls[0][0]).toBe("https://appleid.apple.com/auth/token");
    expect(f.mock.calls[1][0]).toBe("https://appleid.apple.com/auth/revoke");
    const sent = new URLSearchParams(f.mock.calls[1][1].body);
    expect(sent.get("token")).toBe("r1");
    expect(sent.get("token_type_hint")).toBe("refresh_token");
  });
  it("says so when Apple rejects the code", async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(json({ error: "invalid_grant" }, false));
    const r = await revokeWithCode("code-1234567", cfg, f);
    expect(r.ok).toBe(false);
    expect(f).toHaveBeenCalledTimes(1);
  });
});
