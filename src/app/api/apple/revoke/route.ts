import { appleConfig, looksLikeCode, revokeWithCode } from "@/lib/apple";

/** Called by the iPhone app when someone deletes their account: revokes their Sign in with Apple link.
 *  Body: { "authorizationCode": "<from a fresh Sign in with Apple>" }. Nothing is stored or logged. */
export async function POST(req: Request) {
  const cfg = appleConfig();
  if (!cfg)
    return Response.json(
      { error: "Sign in with Apple isn’t set up on the server yet." },
      { status: 503 },
    );
  let body: { authorizationCode?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json(
      { error: "Send JSON with an authorizationCode." },
      { status: 400 },
    );
  }
  if (!looksLikeCode(body.authorizationCode))
    return Response.json(
      { error: "That authorization code doesn’t look right." },
      { status: 400 },
    );
  const r = await revokeWithCode(body.authorizationCode, cfg).catch(() => ({
    ok: false as const,
    status: 502,
    error: "Couldn’t reach Apple. Try again in a moment.",
  }));
  if (!r.ok) return Response.json({ error: r.error }, { status: r.status });
  return Response.json(
    { ok: true },
    { headers: { "cache-control": "no-store" } },
  );
}
