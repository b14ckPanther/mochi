'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { signIn, signOut, useSession } from '@/lib/auth-client';
import type { TeacherMood } from '@/components/teacher/TeacherScene';

const TeacherScene = dynamic(() => import('@/components/teacher/TeacherScene'), { ssr: false, loading: () => <div className="h-full w-full" /> });

type Provider = 'google' | 'github';
const SPROUT = 'M12 2.6v18.8M3.9 7.3l16.2 9.4M3.9 16.7l16.2-9.4';

function Mark({ p }: { p: Provider }) {
  if (p === 'github')
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[18px] w-[18px]">
        <path fill="currentColor" d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.56-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[18px] w-[18px]">
      <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.57-5.15 3.57-8.81Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.95H1.27v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58v-3.1H1.27a12 12 0 0 0 0 10.78l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.43-3.43A11.5 11.5 0 0 0 12 0 12 12 0 0 0 1.27 6.61l4 3.1C6.22 6.88 8.87 4.77 12 4.77Z" />
    </svg>
  );
}

const NAME: Record<Provider, string> = { google: 'Google', github: 'GitHub' };

export default function SignIn({ providers, startNew, failed }: { providers: Provider[]; startNew: boolean; failed: boolean }) {
  const { data: session, isPending } = useSession();
  const [isNew, setIsNew] = useState(startNew);
  const [busy, setBusy] = useState<Provider | null>(null);
  const [hover, setHover] = useState(false);
  const [petted, setPetted] = useState(0);
  const [error, setError] = useState(failed);
  useEffect(() => {
    if (!petted) return;
    const t = window.setTimeout(() => setPetted(0), 2200);
    return () => window.clearTimeout(t);
  }, [petted]);

  // Mochi follows along: dozes until you come close, perks up at the buttons, cheers when you go
  const mood: TeacherMood = busy || session ? 'celebrate' : petted ? 'laugh' : error ? 'encourage' : hover ? 'happy' : 'idle';

  const go = (p: Provider) => {
    setBusy(p);
    setError(false);
    void signIn.social({ provider: p, callbackURL: '/learn', errorCallbackURL: '/signin?error=1' }).catch(() => {
      setBusy(null);
      setError(true);
    });
  };
  const first = session?.user.name?.split(' ')[0];

  return (
    <div className="relative flex min-h-[100dvh] flex-col bg-ink text-text lg:grid lg:grid-cols-[1.1fr_1fr]">
      {/* Mochi's side */}
      <div className="relative h-[42dvh] shrink-0 overflow-hidden lg:h-auto lg:min-h-[100dvh]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_55%_at_50%_62%,rgb(217_119_87/0.22),transparent_70%)]" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink to-transparent lg:hidden" />
        <div className="absolute inset-0">
          <TeacherScene mood={mood} onPet={() => setPetted(Date.now())} level={3} className="h-full w-full" />
        </div>
        <Link href="/" className="absolute left-6 top-6 z-10 flex items-center gap-2 font-display text-[20px] font-extrabold tracking-tight">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 text-hot">
            <path d={SPROUT} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
          Mochi
        </Link>
        <p className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 text-[14px] text-mute lg:block" aria-live="polite">
          {petted ? 'That tickles.' : 'You can pet it.'}
        </p>
      </div>

      {/* the form */}
      <div className="flex flex-1 flex-col px-6 pb-10 lg:relative lg:border-l lg:border-line lg:bg-panel lg:px-14">
        <nav aria-label="Site" className="absolute right-6 top-5 z-20 flex items-center justify-end gap-5 text-[14.5px] text-soft lg:static lg:gap-6 lg:pt-6">
          <Link href="/" className="transition hover:text-text">Home</Link>
          <Link href="/plans" className="transition hover:text-text">Plans</Link>
          <Link href="/learn" className="rounded-full border border-line px-4 py-2 transition hover:border-accent hover:text-text">Open the app</Link>
        </nav>

        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-10">
          {isPending ? (
            <div className="h-[340px]" />
          ) : session ? (
            <>
              <h1 className="font-display text-[clamp(34px,3.6vw,46px)] font-extrabold leading-[1] tracking-[-0.035em]">{first ? `Hi, ${first}.` : 'You’re signed in.'}</h1>
              <p className="mt-4 text-[16px] leading-relaxed text-soft">Signed in as {session.user.email}. Your progress is saved to your account.</p>
              <Link href="/learn" className="mt-8 block rounded-full border border-transparent bg-accent px-5 py-3.5 text-center text-[15.5px] font-medium text-ink transition hover:bg-hot">
                Open the app
              </Link>
              <button type="button" onClick={() => void signOut()} className="mt-3 w-full rounded-full border border-line px-5 py-3.5 text-[15.5px] text-text transition hover:border-accent">
                Sign out
              </button>
            </>
          ) : (
            <>
              <h1 className="font-display text-[clamp(34px,3.6vw,46px)] font-extrabold leading-[1] tracking-[-0.035em]">{isNew ? 'Create your account' : 'Welcome back'}</h1>
              <p className="mt-4 text-[16px] leading-relaxed text-soft">
                {isNew ? 'Free, no card. 15 messages a day with Mochi, and your progress on every device.' : 'Sign in to pick up where you left off, on any device.'}
              </p>

              {error ? (
                <p role="alert" className="mt-6 rounded-2xl border border-bad/40 bg-bad/10 px-4 py-3 text-[14.5px] leading-relaxed text-text">
                  That didn’t go through. Try again, or use the other option.
                </p>
              ) : null}

              <div className="mt-8 space-y-3" onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)} onFocus={() => setHover(true)} onBlur={() => setHover(false)}>
                {providers.length ? (
                  providers.map((p) => (
                    <button key={p} type="button" onClick={() => go(p)} disabled={busy !== null} className="flex w-full items-center justify-center gap-3 rounded-full border border-line bg-raise px-5 py-3.5 text-[15.5px] font-medium text-text transition hover:border-accent hover:bg-[#221f1d] disabled:opacity-60">
                      <Mark p={p} />
                      {busy === p ? `Opening ${NAME[p]}…` : `Continue with ${NAME[p]}`}
                    </button>
                  ))
                ) : (
                  <p className="text-[15px] text-mute">Sign-in isn’t switched on here yet.</p>
                )}
              </div>

              <p className="mt-6 text-center text-[14.5px] text-mute">
                {isNew ? 'Already have an account? ' : 'New to Mochi? '}
                <button type="button" onClick={() => setIsNew(!isNew)} className="text-text underline decoration-accent underline-offset-4">
                  {isNew ? 'Sign in' : 'Create an account'}
                </button>
              </p>

              <p className="mt-10 text-center text-[13px] leading-relaxed text-faint">
                No password to remember. By continuing you agree to the{' '}
                <Link href="/terms" className="underline underline-offset-4 hover:text-text">Terms</Link> and{' '}
                <Link href="/privacy" className="underline underline-offset-4 hover:text-text">Privacy Policy</Link>.
              </p>
            </>
          )}
        </div>

        <p className="text-center text-[13.5px] text-mute">
          Or <Link href="/learn" className="text-soft underline decoration-line underline-offset-4 hover:text-text">keep practicing as a guest</Link>, no account needed.
        </p>
      </div>
    </div>
  );
}
