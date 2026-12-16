import { createPrivateKey, sign } from "node:crypto";

/** Sign in with Apple, server side: only what account deletion needs. The iPhone app sends the
 *  authorization code from a fresh sign-in; we swap it for a refresh token and revoke that, which
 *  cuts the link between the person's Apple ID and Mochi. Nothing is stored or logged. */

const APPLE = "https://appleid.apple.com";

export type AppleConfig = {
  teamId: string;
  keyId: string;
  clientId: string;
  privateKey: string;
};

/** Reads the four settings; null when any is missing, so the route can say "not set up" plainly. */
export function appleConfig(
  env: Record<string, string | undefined> = process.env,
): AppleConfig | null {
  const teamId = env.APPLE_TEAM_ID?.trim();
  const keyId = env.APPLE_KEY_ID?.trim();
  const clientId = env.APPLE_CLIENT_ID?.trim();
  // Vercel keeps newlines in multi-line values, but a pasted one-liner has literal \n
  const privateKey = env.APPLE_PRIVATE_KEY?.replace(/\\n/g, "\n").trim();
  if (!teamId || !keyId || !clientId || !privateKey) return null;
  return { teamId, keyId, clientId, privateKey };
}

const b64url = (b: Buffer | string) => Buffer.from(b).toString("base64url");

/** The client secret Apple wants: an ES256 JWT signed with the .p8 key, valid for 5 minutes. */
export function clientSecret(
  c: AppleConfig,
  now = Math.floor(Date.now() / 1000),
): string {
  const head = b64url(JSON.stringify({ alg: "ES256", kid: c.keyId }));
  const body = b64url(
    JSON.stringify({
      iss: c.teamId,
      iat: now,
      exp: now + 300,
      aud: APPLE,
      sub: c.clientId,
    }),
  );
  const key = createPrivateKey(c.privateKey);
  const sig = sign("sha256", Buffer.from(`${head}.${body}`), {
    key,
    dsaEncoding: "ieee-p1363",
  });
  return `${head}.${body}.${b64url(sig)}`;
}

/** An authorization code from Apple: short, URL-safe text. Anything else is refused before we call out. */
export const looksLikeCode = (s: unknown): s is string =>
  typeof s === "string" &&
  s.length >= 10 &&
  s.length <= 512 &&
  /^[A-Za-z0-9._-]+$/.test(s);

type Fetch = typeof fetch;

/** Swap the code for tokens, then revoke the refresh token (or the access token if no refresh token came back). */
export async function revokeWithCode(
  code: string,
  c: AppleConfig,
  f: Fetch = fetch,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const secret = clientSecret(c);
  const form = (o: Record<string, string>) => ({
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(o).toString(),
  });
  const t = await f(
    `${APPLE}/auth/token`,
    form({
      client_id: c.clientId,
      client_secret: secret,
      code,
      grant_type: "authorization_code",
    }),
  );
  if (!t.ok)
    return {
      ok: false,
      status: 400,
      error: "Apple didn’t accept that sign-in. Sign in again and retry.",
    };
  const tok = (await t.json().catch(() => ({}))) as {
    refresh_token?: string;
    access_token?: string;
  };
  const token = tok.refresh_token ?? tok.access_token;
  if (!token)
    return {
      ok: false,
      status: 502,
      error: "Apple sent no token back. Try again in a moment.",
    };
  const r = await f(
    `${APPLE}/auth/revoke`,
    form({
      client_id: c.clientId,
      client_secret: secret,
      token,
      token_type_hint: tok.refresh_token ? "refresh_token" : "access_token",
    }),
  );
  if (!r.ok)
    return {
      ok: false,
      status: 502,
      error:
        "Apple couldn’t revoke the sign-in right now. Try again in a moment.",
    };
  return { ok: true };
}
