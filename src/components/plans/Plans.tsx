'use client';

import Link from 'next/link';
import { useState } from 'react';
import { signIn, signOut, useSession } from '@/lib/auth-client';

type Provider = 'google' | 'github';
const SPROUT = 'M12 2.6v18.8M3.9 7.3l16.2 9.4M3.9 16.7l16.2-9.4';
const LABEL: Record<Provider, string> = { google: 'Continue with Google', github: 'Continue with GitHub' };

/** what every plan gets, so the cards only list what each one adds */
const BASE = ['All 10 lessons and the Python refresh', 'Mock OA, free practice and the LeetCode list', 'Code runs and is graded in your browser', 'Pattern cards and the interview kit'];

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
      <p role="status" className="mt-auto pt-8 text-[15px] leading-relaxed text-text">
        You’re on the list. One email when Pro opens, nothing else.
      </p>
    );
  return (
    <form onSubmit={join} className="mt-auto pt-8">
      <label htmlFor="wl-email" className="text-[14px] text-mute">
        Get one email when it opens
      </label>
      <div className="mt-2 flex gap-2">
        <input id="wl-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="min-w-0 flex-1 rounded-full border border-line bg-well px-4 py-2.5 text-[16px] text-text placeholder:text-faint focus:border-accent focus:outline-none" />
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

export default function Plans({ providers }: { providers: Provider[] }) {
  const { data: session, isPending } = useSession();
  const [busy, setBusy] = useState<Provider | null>(null);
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
        <section className="pt-16 md:pt-24">
          <h1 className="max-w-[820px] font-display text-[clamp(40px,6.4vw,84px)] font-extrabold leading-[0.95] tracking-[-0.04em]">Practice free. Bring your own key when you want more.</h1>
          <p className="mt-6 max-w-[560px] text-[17px] leading-relaxed text-soft">
            Every lesson, drill and mock test is free and always will be. The plans only change how much you can talk to Mochi.
          </p>
        </section>

        <section aria-label="Plans" className="mt-14 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {/* Guest */}
          <article className="flex flex-col rounded-[22px] border border-line bg-panel p-7">
            <h2 className="font-display text-[26px] font-extrabold tracking-tight">Guest</h2>
            <p className="mt-1 text-[15px] text-mute">No sign-in</p>
            <p className="mt-6 font-display text-[44px] font-extrabold leading-none tracking-tight">Free</p>
            <List items={[...BASE, 'Mochi: 3 messages a day', 'Progress saved on this device']} />
            <div className="mt-auto pt-8">
              <Link href="/learn" className="block rounded-full border border-line px-5 py-3 text-center text-[15px] text-text transition hover:border-accent">
                Start practicing
              </Link>
            </div>
          </article>

          {/* Free account: the one most people want, lit by the sprout */}
          <article className="relative flex flex-col rounded-[22px] border border-accent/60 bg-raise p-7 shadow-[0_0_0_1px_rgb(217_119_87/0.15),0_30px_80px_-30px_rgb(255_164_94/0.45)]">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-10 -top-px h-px bg-gradient-to-r from-transparent via-hot to-transparent" />
            <h2 className="font-display text-[26px] font-extrabold tracking-tight">Free account</h2>
            <p className="mt-1 text-[15px] text-mute">Sign in with Google or GitHub</p>
            <p className="mt-6 font-display text-[44px] font-extrabold leading-none tracking-tight">Free</p>
            <List items={['Everything a guest gets', 'Mochi: 15 messages a day on Haiku', 'Live guide and solve sessions', 'Progress follows you to any device']} />
            <div className="mt-auto space-y-2 pt-8">
              {isPending ? (
                <div className="h-[46px]" />
              ) : session ? (
                <>
                  <p className="text-[15px] text-soft">Signed in{name ? ` as ${name}` : ''}.</p>
                  <Link href="/learn" className="block rounded-full bg-accent px-5 py-3 text-center text-[15px] font-medium text-ink transition hover:bg-hot">
                    Open the app
                  </Link>
                  <button type="button" onClick={() => void signOut()} className="w-full py-1 text-[14px] text-mute transition hover:text-text">
                    Sign out
                  </button>
                </>
              ) : providers.length ? (
                providers.map((p, i) => (
                  <button key={p} type="button" onClick={() => go(p)} disabled={busy !== null} className={`block w-full rounded-full px-5 py-3 text-[15px] font-medium transition disabled:opacity-60 ${i === 0 ? 'bg-accent text-ink hover:bg-hot' : 'border border-line text-text hover:border-accent'}`}>
                    {busy === p ? 'Opening…' : LABEL[p]}
                  </button>
                ))
              ) : (
                <p className="text-[15px] text-mute">Sign-in opens soon.</p>
              )}
            </div>
          </article>

          {/* Own key */}
          <article className="flex flex-col rounded-[22px] border border-line bg-panel p-7">
            <h2 className="font-display text-[26px] font-extrabold tracking-tight">Your own key</h2>
            <p className="mt-1 text-[15px] text-mute">A Claude API key from Anthropic</p>
            <p className="mt-6 font-display text-[44px] font-extrabold leading-none tracking-tight">Per use</p>
            <List items={['Everything a free account gets', 'Unlimited messages', 'Pick Opus, Sonnet or Haiku', 'You pay Anthropic directly, usually cents a session']} />
            <div className="mt-auto space-y-2 pt-8">
              <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener noreferrer" className="block rounded-full border border-line px-5 py-3 text-center text-[15px] text-text transition hover:border-accent">
                Get a key from Anthropic
              </a>
              <p className="text-center text-[14px] text-mute">Adding it inside Mochi arrives soon.</p>
            </div>
          </article>

          {/* Pro */}
          <article className="flex flex-col rounded-[22px] border border-dashed border-line p-7">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-[26px] font-extrabold tracking-tight text-soft">Pro</h2>
              <span className="rounded-full border border-line px-3 py-1 text-[13px] text-hot">Coming soon</span>
            </div>
            <p className="mt-1 text-[15px] text-mute">No key to manage</p>
            <p className="mt-6 font-display text-[44px] font-extrabold leading-none tracking-tight text-faint">Soon</p>
            <List dim items={['Everything, with no daily limit', 'The best models by default', 'No API key needed']} />
            <Waitlist email={session?.user.email} />
          </article>
        </section>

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
