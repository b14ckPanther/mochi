/**
 * The rules for how much Mochi each learner gets, kept free of the database so they can be tested.
 *
 * Guests get a few messages a day, signed-in learners more, and everyone runs on Haiku. A "message"
 * is one thing the learner asks. A live session may need several model calls to answer one ask, so
 * the first call hands back a signed turn pass and the follow-up calls show it instead of spending
 * again. Every call still counts against a site-wide budget, which is what protects the bill.
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export type Plan = 'guest' | 'account' | 'owner';

export const LIMITS: Record<Exclude<Plan, 'owner'>, number> = { guest: 3, account: 15 };
/** model calls one turn pass may cover: the agent loop stops at 14 */
export const TURN_CALLS = 14;
/** how long a turn pass lasts */
export const TURN_MS = 5 * 60_000;
export const FREE_MODEL = 'claude-haiku-5-5';
export const ALL_MODELS = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'] as const;

/** Today's bucket. Counts reset at midnight UTC. */
export function dayKey(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** Guests are counted by a salted hash of their address, never the address itself. */
export function guestKey(ip: string, salt: string): string {
  return 'g:' + createHash('sha256').update(salt + '|' + ip.trim().toLowerCase()).digest('base64url').slice(0, 22);
}

/** The first address in x-forwarded-for is the visitor's (Vercel sets it). */
export function clientIp(forwarded: string | null, real: string | null): string {
  const first = forwarded?.split(',')[0]?.trim();
  return first || real?.trim() || 'unknown';
}

/** Which model a plan may use: owners pick, everyone else gets Haiku. */
export function modelFor(plan: Plan, asked: string | undefined): string {
  if (plan !== 'owner') return FREE_MODEL;
  return asked && (ALL_MODELS as readonly string[]).includes(asked) ? asked : 'claude-opus-5-5';
}

export function limitFor(plan: Plan): number | null {
  return plan === 'owner' ? null : LIMITS[plan];
}

export function isOwner(email: string | null | undefined, list: string | undefined): boolean {
  if (!email || !list) return false;
  const me = email.trim().toLowerCase();
  return list.split(',').some((e) => e.trim().toLowerCase() === me);
}

function sign(body: string, secret: string): string {
  return createHmac('sha256', secret).update(body).digest('base64url');
}

/** A pass for the rest of one turn, tied to who asked and when it expires. */
export function makeTurnPass(who: string, secret: string, now = Date.now()): { pass: string; id: string } {
  const id = randomBytes(9).toString('base64url');
  const exp = now + TURN_MS;
  const body = `${id}.${exp}`;
  return { pass: `${body}.${sign(`${who}|${body}`, secret)}`, id };
}

/** The pass's id when it is genuine, belongs to `who` and has not expired; otherwise null. */
export function readTurnPass(pass: unknown, who: string, secret: string, now = Date.now()): string | null {
  if (typeof pass !== 'string') return null;
  const parts = pass.split('.');
  if (parts.length !== 3) return null;
  const [id, exp, sig] = parts;
  if (!/^\d+$/.test(exp) || Number(exp) < now) return null;
  const want = Buffer.from(sign(`${who}|${id}.${exp}`, secret));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  return id;
}
