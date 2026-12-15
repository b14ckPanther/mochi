'use client';

import Link from 'next/link';
import { useSession } from '@/lib/auth-client';

/** Who is signed in, as a small chip: their picture (or initial) and first name, or a Sign in link. */
export function AccountChip({ className = '', compact = false }: { className?: string; compact?: boolean }) {
  const { data, isPending } = useSession();
  if (isPending) return <span className={`inline-block h-9 ${compact ? 'w-20' : 'w-full'} ${className}`} aria-hidden="true" />;
  if (!data)
    return (
      <Link href="/signin" className={`inline-flex items-center justify-center gap-2 rounded-full border border-line px-4 py-2 text-[13.5px] text-text transition hover:border-accent ${compact ? '' : 'w-full'} ${className}`}>
        Sign in
      </Link>
    );
  const name = data.user.name?.split(' ')[0] || data.user.email.split('@')[0];
  return (
    <Link href="/signin" title={`Signed in as ${data.user.email}`} className={`group inline-flex min-w-0 items-center gap-2.5 rounded-full border border-line py-1 pl-1 pr-3.5 text-[13.5px] text-text transition hover:border-accent ${compact ? '' : 'w-full'} ${className}`}>
      {data.user.image ? (
        // a remote avatar from Google or GitHub; tiny, so a plain img is fine
        // eslint-disable-next-line @next/next/no-img-element
        <img src={data.user.image} alt="" referrerPolicy="no-referrer" className="h-7 w-7 shrink-0 rounded-full object-cover" />
      ) : (
        <span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent/20 text-[12.5px] font-medium text-hot">{name.slice(0, 1).toUpperCase()}</span>
      )}
      <span className="min-w-0 truncate">{name}</span>
      {compact ? null : <span className="ml-auto shrink-0 text-[12px] text-mute transition group-hover:text-soft">Account</span>}
    </Link>
  );
}
