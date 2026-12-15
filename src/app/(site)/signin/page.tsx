import type { Metadata } from 'next';
import { enabledProviders } from '@/lib/auth';
import SignIn from '@/components/signin/SignIn';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to Mochi with Google or GitHub. Free, and your progress comes with you.',
  robots: { index: false, follow: true },
};

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ mode?: string; error?: string }> }) {
  const q = await searchParams;
  return <SignIn providers={enabledProviders} startNew={q.mode === 'signup'} failed={Boolean(q.error)} />;
}
