'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { signIn, signOut, useSession } from '@/lib/auth-client';

type Provider = 'google' | 'github';
const SPROUT = 'M12 2.6v18.8M3.9 7.3l16.2 9.4M3.9 16.7l16.2-9.4';
const LABEL: Record<Provider, string> = { google: 'Continue with Google', github: 'Continue with GitHub' };


const FAQ = [
  {
    q: 'What counts as a message?',
    a: 'Each time you ask Mochi something, or press one of its buttons like “Check my approach”. A live guide or solve session counts as one message per step Mochi takes. The lessons, drills, grading and everything else never count.',
  },
  {
    q: 'Why Haiku on the free account?',
    a: 'Haiku is Claude’s fastest model and it explains interview problems well. It keeps Mochi free for everyone. With your own key you can pick Sonnet or Opus for harder explanations.',
  },
  {
    q: 'How does my own key work?',
    a: 'You create a key in the Anthropic Console and paste it into Mochi. Anthropic charges you for what you use, usually a few cents a session. Mochi never stores it on its servers or in logs.',
  },
  {
    q: 'What will Pro be?',
    a: 'Unlimited Mochi on the best models without managing a key. There is no price yet, and nothing is charged today. Join the list and you’ll get one email when it opens.',
  },
];

function Tick({ dim }: { dim?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={`mt-[5px] h-[14px] w-[14px] shrink-0 ${dim ? 'text-faint' : 'text-accent'}`}>
      <path d="M3 8.4l3.1 3L13 4.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function List({ items, dim }: { items: string[]; dim?: boolean }) {
  return (
    <ul className="mt-6 space-y-2.5 text-[15px] leading-snug text-soft">
      {items.map((t) => (
        <li key={t} className="flex gap-2.5">
          <Tick dim={dim} />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

function Waitlist({ email: known }: { email?: string }) {
  const [email, setEmail] = useState(known ?? '');
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [msg, setMsg] = useState('');
  const join = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setState('busy');
    const website = (new FormData(e.currentTarget).get('website') as string) || '';
    try {
      const r = await fetch('/api/waitlist', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, website }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Something went wrong. Try again in a moment.');
      setState('done');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Something went wrong. Try again in a moment.');
      setState('error');
    }
  };
  if (state === 'done')
    return (
      <p role="status" className="text-[15px] leading-relaxed text-text">
        You’re on the list. One email when Pro opens, nothing else.
      </p>
    );
  return (
    <form onSubmit={join}>
      <label htmlFor="wl-email" className="sr-only">
        Email
      </label>
      <div className="mt-2 flex gap-2">
        <input id="wl-email" type="email" required autoFocus autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="min-w-0 flex-1 rounded-full border border-line bg-well px-4 py-2.5 text-[16px] text-text placeholder:text-faint focus:border-accent focus:outline-none" />
        <button type="submit" disabled={state === 'busy'} className="rounded-full border border-line px-4 py-2.5 text-[15px] text-text transition hover:border-accent disabled:opacity-60">
          {state === 'busy' ? 'Joining' : 'Join'}
        </button>
      </div>
      {/* left empty by people, filled in by bots */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      {state === 'error' ? (
        <p role="alert" className="mt-2 text-[14px] text-bad">
          {msg}
        </p>
      ) : null}
    </form>
  );
}

/** A small centered window for the step a card's button starts: picking a sign-in, joining the list. */
function Dialog({ title, text, onClose, children }: { title: string; text: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    const html = document.documentElement;
    const was = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', esc);
      html.style.overflow = was;
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="plan-dialog-title" onClick={(e) => e.stopPropagation()} className="w-full max-w-[400px] rounded-[22px] border border-line bg-raise p-7 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.8)]">
        <div className="flex items-start justify-between gap-4">
          <h2 id="plan-dialog-title" className="font-display text-[24px] font-extrabold leading-tight tracking-tight">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 grid h-10 w-10 place-items-center rounded-full text-mute transition hover:text-text">
            <svg viewBox="0 0 16 16" aria-hidden="true" className="h-4 w-4"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </button>
        </div>
        <p className="mt-2 text-[15px] leading-relaxed text-soft">{text}</p>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}

const BTN = 'block w-full rounded-full px-5 py-3 text-center text-[15px] font-medium transition disabled:opacity-60';
const PRIMARY = `${BTN} border border-transparent bg-accent text-ink hover:bg-hot`;
const QUIET = `${BTN} border border-line text-text hover:border-accent`;

/** Every plan has the same parts in the same places: name, one-line note, price, list, one button. */
function Card({ name, note, price, items, action, lit, soon }: { name: string; note: string; price: string; items: string[]; action: React.ReactNode; lit?: boolean; soon?: boolean }) {
  return (
    <article className={`relative flex flex-col rounded-[22px] p-7 ${lit ? 'border border-accent/60 bg-raise shadow-[0_0_0_1px_rgb(217_119_87/0.15),0_30px_80px_-30px_rgb(255_164_94/0.45)]' : 'border border-line bg-panel'}`}>
      {lit ? <div aria-hidden="true" className="pointer-events-none absolute inset-x-10 -top-px h-px bg-gradient-to-r from-transparent via-hot to-transparent" /> : null}
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-[24px] font-extrabold tracking-tight">{name}</h2>
        {soon ? <span className="rounded-full border border-line px-3 py-1 text-[13px] text-hot">Coming soon</span> : null}
      </div>
      <p className="mt-1 text-[15px] text-mute">{note}</p>
      <p className={`mt-6 font-display text-[40px] font-extrabold leading-none tracking-tight ${soon ? 'text-faint' : ''}`}>{price}</p>
      <List items={items} dim={soon} />
      <div className="mt-auto pt-8">{action}</div>
    </article>
  );
}

export default function Plans({ providers }: { providers: Provider[] }) {
  const { data: session, isPending } = useSession();
  const [busy, setBusy] = useState<Provider | null>(null);
  const [open, setOpen] = useState<'signin' | 'waitlist' | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const go = (p: Provider) => {
    setBusy(p);
    void signIn.social({ provider: p, callbackURL: '/learn' }).catch(() => setBusy(null));
  };
  const name = session?.user.name?.split(' ')[0];

  return (
    <div className="min-h-screen bg-ink text-text">
      <header className="mx-auto flex max-w-[1180px] items-center justify-between px-6 pt-7">
        <Link href="/" className="flex items-center gap-2 font-display text-[20px] font-extrabold tracking-tight">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 text-hot">
            <path d={SPROUT} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
          Mochi
        </Link>
        <Link href="/learn" className="rounded-full border border-line px-4 py-2 text-[14px] text-soft transition hover:border-accent hover:text-text">
          Open the app
        </Link>
      </header>

      <main className="mx-auto max-w-[1180px] px-6 pb-24">
        <section className="pt-14 md:pt-20">
          <h1 className="max-w-[640px] font-display text-[clamp(34px,4.2vw,54px)] font-extrabold leading-[1] tracking-[-0.035em]">Practice free. Bring your own key for more.</h1>
          <p className="mt-5 max-w-[560px] text-[17px] leading-relaxed text-soft">
            Every lesson, drill and mock test is free and always will be. The plans only change how much you can talk to Mochi.
          </p>
        </section>

        <section aria-label="Plans" className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Card name="Guest" note="No sign-in" price="Free" items={['All lessons, drills and mock tests', 'Code graded in your browser', 'Mochi: 3 messages a day', 'Progress saved on this device']} action={<Link href="/learn" className={QUIET}>Start practicing</Link>} />
          <Card
            lit
            name="Free account"
            note="Google or GitHub"
            price="Free"
            items={['Everything a guest gets', 'Mochi: 15 messages a day', 'Live guide and solve sessions', 'Progress on every device']}
            action={
              isPending ? (
                <div className="h-[48px]" />
              ) : session ? (
                <Link href="/learn" className={PRIMARY}>{name ? `Continue as ${name}` : 'Open the app'}</Link>
              ) : (
                <button type="button" onClick={() => setOpen('signin')} className={PRIMARY}>Sign in free</button>
              )
            }
          />
          <Card name="Your own key" note="A Claude API key" price="Per use" items={['Everything an account gets', 'Unlimited messages', 'Pick Opus, Sonnet or Haiku', 'Pay Anthropic, cents a session']} action={<a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener noreferrer" className={QUIET}>Get a key</a>} />
          <Card soon name="Pro" note="No key to manage" price="Soon" items={['No daily limit', 'The best models by default', 'No API key needed']} action={<button type="button" onClick={() => setOpen('waitlist')} className={QUIET}>Join the waitlist</button>} />
        </section>
        {session ? (
          <p className="mt-5 text-[14px] text-mute">
            Signed in as {session.user.email}.{' '}
            <button type="button" onClick={() => void signOut()} className="underline decoration-line underline-offset-4 transition hover:text-text">Sign out</button>
          </p>
        ) : null}
        {open === 'signin' ? (
          <Dialog title="Sign in to Mochi" text="Free, no card. Your progress comes with you to any device." onClose={close}>
            <div className="space-y-2">
              {providers.length ? (
                providers.map((p) => (
                  <button key={p} type="button" onClick={() => go(p)} disabled={busy !== null} className={p === providers[0] ? PRIMARY : QUIET}>
                    {busy === p ? 'Opening…' : LABEL[p]}
                  </button>
                ))
              ) : (
                <p className="text-[15px] text-mute">Sign-in opens soon.</p>
              )}
            </div>
            <p className="mt-5 text-[13px] leading-relaxed text-mute">
              By signing in you agree to the <Link href="/terms" className="underline underline-offset-4 hover:text-text">Terms</Link> and <Link href="/privacy" className="underline underline-offset-4 hover:text-text">Privacy Policy</Link>.
            </p>
          </Dialog>
        ) : null}
        {open === 'waitlist' ? (
          <Dialog title="Join the Pro waitlist" text="One email when Pro opens. Nothing else, and nothing to pay today." onClose={close}>
            <Waitlist email={session?.user.email} />
          </Dialog>
        ) : null}

        <section className="mt-24 grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
          <h2 className="font-display text-[clamp(30px,3.6vw,44px)] font-extrabold leading-[1] tracking-[-0.03em]">Questions people ask</h2>
          <dl className="divide-y divide-line border-y border-line">
            {FAQ.map((f) => (
              <div key={f.q} className="py-6">
                <dt className="text-[17px] font-medium text-text">{f.q}</dt>
                <dd className="mt-2 max-w-[620px] text-[15.5px] leading-relaxed text-soft">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <nav aria-label="Policies" className="mt-20 flex flex-wrap gap-x-7 gap-y-3 text-[14px] text-mute">
          <Link href="/terms" className="hover:text-text">Terms of Use</Link>
          <Link href="/privacy" className="hover:text-text">Privacy Policy</Link>
          <Link href="/accessibility" className="hover:text-text">Accessibility Statement</Link>
        </nav>
      </main>
    </div>
  );
}
