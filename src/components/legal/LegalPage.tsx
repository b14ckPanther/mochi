import Link from 'next/link';
import SiteTop from '@/components/SiteTop';

export const UPDATED = '15 December 2026';
export const CONTACT = 'nouraldenmousa.is@gmail.com';

const PAGES = [
  { href: '/plans', label: 'Plans' },
  { href: '/terms', label: 'Terms of Use' },
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/accessibility', label: 'Accessibility Statement' },
];

/** The shared frame for the small print: Mochi's dark page, one readable column, the three pages linked. */
export default function LegalPage({ title, intro, children, here }: { title: string; intro: string; children: React.ReactNode; here: string }) {
  return (
    <div className="legal min-h-screen bg-ink text-text">
      <SiteTop><header className="mx-auto flex max-w-[760px] items-center justify-between px-6 pt-8">
        <Link href="/" className="font-display text-[20px] font-extrabold tracking-tight">Mochi</Link>
        <Link href="/learn" className="rounded-full border border-line px-4 py-2 text-[14px] text-soft transition hover:border-accent hover:text-text">Open the app</Link>
      </header></SiteTop>
      <main className="mx-auto max-w-[760px] px-6 pb-24 pt-10">
        <h1 className="font-display text-[clamp(38px,6vw,64px)] font-extrabold leading-[0.98] tracking-[-0.035em]">{title}</h1>
        <p className="mt-6 max-w-[620px] text-[17px] leading-relaxed text-soft">{intro}</p>
        <p className="mt-3 text-[14px] text-mute">Last updated {UPDATED}</p>
        <div className="legal-body mt-12">{children}</div>
        <nav aria-label="Policies" className="mt-20 flex flex-wrap gap-x-7 gap-y-3 border-t border-line pt-8 text-[14px] text-mute">
          {PAGES.map((p) => (
            <Link key={p.href} href={p.href} aria-current={p.href === here ? 'page' : undefined} className="transition hover:text-text aria-[current=page]:text-text">{p.label}</Link>
          ))}
          <a href={`mailto:${CONTACT}`} className="transition hover:text-text">{CONTACT}</a>
        </nav>
      </main>
    </div>
  );
}
