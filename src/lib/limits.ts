import 'server-only';
import { and, eq, sql } from 'drizzle-orm';
import { headers } from 'next/headers';
import { db } from '@/db';
import { usage } from '@/db/schema';
import { auth } from '@/lib/auth';
import { clientIp, dayKey, guestKey, isOwner, limitFor, type Plan } from '@/lib/quota';

/** model calls the whole site may make in a day; the backstop for the bill */
export const SITE_BUDGET = Number(process.env.MOCHI_DAILY_BUDGET) || 600;
const SECRET = process.env.BETTER_AUTH_SECRET || 'mochi-dev-secret';
/** in development limits stay off unless MOCHI_LIMITS=on, so working on Mochi locally isn't capped */
const ON = process.env.NODE_ENV === 'production' || process.env.MOCHI_LIMITS === 'on';

export type Who = { plan: Plan; key: string };

/** Who is asking: a signed-in learner, the owner, or a guest known only by a hashed address. */
export async function who(): Promise<Who> {
  const h = await headers();
  const session = await auth.api.getSession({ headers: h }).catch(() => null);
  if (!ON || (session && isOwner(session.user.email, process.env.MOCHI_UNLIMITED_EMAILS))) return { plan: 'owner', key: session ? 'u:' + session.user.id : 'owner' };
  if (session) return { plan: 'account', key: 'u:' + session.user.id };
  return { plan: 'guest', key: guestKey(clientIp(h.get('x-forwarded-for'), h.get('x-real-ip')), SECRET) };
}

export const secret = () => SECRET;

/**
 * Spend one from `key`'s count for today, but only while it is under `limit`. One statement, so two
 * requests at once can't both slip past the limit. True when it was spent.
 */
export async function spend(key: string, limit: number): Promise<boolean> {
  const day = dayKey();
  const rows = await db
    .insert(usage)
    .values({ key, day, count: 1 })
    .onConflictDoUpdate({ target: [usage.key, usage.day], set: { count: sql`${usage.count} + 1` }, setWhere: sql`${usage.count} < ${limit}` })
    .returning({ count: usage.count });
  return rows.length > 0 && limit > 0;
}

/** Give one back, when the call it paid for failed. */
export async function refund(key: string): Promise<void> {
  await db
    .update(usage)
    .set({ count: sql`greatest(${usage.count} - 1, 0)` })
    .where(and(eq(usage.key, key), eq(usage.day, dayKey())))
    .catch(() => {});
}

export async function used(key: string): Promise<number> {
  const rows = await db.select({ count: usage.count }).from(usage).where(and(eq(usage.key, key), eq(usage.day, dayKey())));
  return rows[0]?.count ?? 0;
}

export type Charge = { ok: true; refund: () => Promise<void> } | { ok: false; status: number; body: { error: 'LIMIT' | 'BUSY_TODAY'; plan: Plan; limit: number | null } };

/**
 * Pay for one model call. `fresh` is true when it starts something the learner asked for, which
 * spends one of their messages; follow-up calls inside the same turn pay only the site budget.
 */
export async function charge(w: Who, fresh: boolean): Promise<Charge> {
  if (w.plan === 'owner') return { ok: true, refund: async () => {} };
  const limit = limitFor(w.plan)!;
  if (!(await spend('site', SITE_BUDGET))) return { ok: false, status: 429, body: { error: 'BUSY_TODAY', plan: w.plan, limit } };
  if (fresh && !(await spend(w.key, limit))) {
    await refund('site');
    return { ok: false, status: 429, body: { error: 'LIMIT', plan: w.plan, limit } };
  }
  return {
    ok: true,
    refund: async () => {
      await refund('site');
      if (fresh) await refund(w.key);
    },
  };
}
