import { used, who } from '@/lib/limits';
import { FREE_MODEL, limitFor } from '@/lib/quota';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** What the learner has left today, for the teacher panel. */
export async function GET() {
  const w = await who();
  const limit = limitFor(w.plan);
  if (limit === null) return Response.json({ plan: w.plan, limit: null, left: null, model: null });
  const n = await used(w.key).catch(() => 0);
  return Response.json({ plan: w.plan, limit, left: Math.max(0, limit - n), model: FREE_MODEL }, { headers: { 'cache-control': 'no-store' } });
}
