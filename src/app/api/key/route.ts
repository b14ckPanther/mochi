import Anthropic from '@anthropic-ai/sdk';
import { ownKeyFrom } from '@/lib/ownkey';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Checks a learner's own key before the app starts using it. Listing models costs nothing and
 * fails the same way a real call would for a wrong or revoked key. The key is not kept.
 */
export async function POST(req: Request) {
  const key = ownKeyFrom(req.headers);
  if (!key) return Response.json({ ok: false, error: 'SHAPE' }, { status: 400 });
  try {
    await new Anthropic({ apiKey: key }).models.list({ limit: 1 });
    return Response.json({ ok: true }, { headers: { 'cache-control': 'no-store' } });
  } catch (e: unknown) {
    const status = (e as { status?: number }).status;
    const error = status === 401 ? 'REJECTED' : status === 403 ? 'NO_ACCESS' : status === 429 ? 'RATE' : 'UNREACHABLE';
    return Response.json({ ok: false, error }, { status: 200 });
  }
}
