import { headers } from 'next/headers';
import { db } from '@/db';
import { waitlist } from '@/db/schema';
import { auth } from '@/lib/auth';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Join the Pro waitlist. Safe to call twice: the second time changes nothing. */
export async function POST(req: Request) {
  let body: { email?: unknown; website?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Send JSON with an email.' }, { status: 400 });
  }
  // a hidden field people never see: bots fill it in, so pretend it worked
  if (typeof body.website === 'string' && body.website) return Response.json({ ok: true });
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email.length > 254 || !EMAIL.test(email)) return Response.json({ error: 'That email address doesn’t look right.' }, { status: 400 });
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  await db.insert(waitlist).values({ email, userId: session?.user.id ?? null }).onConflictDoNothing();
  return Response.json({ ok: true });
}
