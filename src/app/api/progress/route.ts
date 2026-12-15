import { headers } from 'next/headers';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db, schema } from '@/db';

const MAX_BYTES = 512 * 1024;

async function who() {
  const s = await auth.api.getSession({ headers: await headers() });
  return s?.user.id ?? null;
}

/** the signed-in learner's saved progress, or null if they have none yet */
export async function GET() {
  const id = await who();
  if (!id) return Response.json({ error: 'signed out' }, { status: 401 });
  const [row] = await db.select().from(schema.progress).where(eq(schema.progress.userId, id)).limit(1);
  return Response.json(row ? { data: row.data, savedAt: row.savedAt.getTime() } : null);
}

/** save it: the newer copy wins, so an old tab can't overwrite newer work */
export async function PUT(req: Request) {
  const id = await who();
  if (!id) return Response.json({ error: 'signed out' }, { status: 401 });
  const raw = await req.text();
  if (raw.length > MAX_BYTES) return Response.json({ error: 'too large' }, { status: 413 });
  let body: { data?: unknown; savedAt?: number };
  try { body = JSON.parse(raw); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }
  if (!body.data || typeof body.data !== 'object' || typeof body.savedAt !== 'number') return Response.json({ error: 'bad body' }, { status: 400 });
  const savedAt = new Date(Math.min(body.savedAt, Date.now()));
  const [row] = await db.select({ savedAt: schema.progress.savedAt }).from(schema.progress).where(eq(schema.progress.userId, id)).limit(1);
  if (row && row.savedAt >= savedAt) return Response.json({ ok: true, kept: 'server' });
  await db.insert(schema.progress).values({ userId: id, data: body.data, savedAt })
    .onConflictDoUpdate({ target: schema.progress.userId, set: { data: body.data, savedAt } });
  return Response.json({ ok: true });
}
