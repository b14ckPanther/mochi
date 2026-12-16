'use client';
import Link from 'next/link';
import { useState } from 'react';
import { CodeIcon, GitHubIcon, GlobeIcon, LinkedInIcon, MailIcon } from './icons';
import { Sprout } from './ui';
import { useInApp } from '@/lib/appmode';

const ME = [
  { label: 'Portfolio', href: 'https://zangeel.dev', Icon: GlobeIcon },
  { label: 'GitHub', href: 'https://github.com/b14ckPanther', Icon: GitHubIcon },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/nouraldenmousa/', Icon: LinkedInIcon },
];
const MOCHI = [
  { label: 'Plans', href: '/plans' },
  { label: 'Sign in', href: '/signin' },
  { label: 'About Mochi', href: '/' },
];
const SMALL = [
  { label: 'Terms of Use', href: '/terms' },
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Accessibility', href: '/accessibility' },
];
const EMAIL = 'nouraldenmousa.is@gmail.com';
const link = 'inline-flex items-center gap-2.5 py-1 text-soft transition hover:text-text';

/** The bottom of every app page: what Mochi is, who made it, and the small print. */
export default function Footer() {
  const [copied, setCopied] = useState(false);
  const app = useInApp();
  return (
    <footer className="mt-24 border-t border-line pb-10 pt-10 text-[14px]">
      <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
        <div className="max-w-[360px]">
          <div className="flex items-center gap-2 font-display text-[19px] font-extrabold tracking-tight text-text">
            <Sprout size={16} />
            Mochi
          </div>
          <p className="mt-3 leading-relaxed text-mute">A small teacher for coding assessments. Free and open source. Mochi and every problem here are original.</p>
          <a href="https://github.com/b14ckPanther/mochi" target="_blank" rel="noopener noreferrer" className={`${link} mt-3`}>
            <CodeIcon />
            Read the source
          </a>
        </div>

        <div>
          <h2 className="text-[13px] font-medium text-faint">Made by Nour Alden Mousa</h2>
          <ul className="mt-3 space-y-1">
            {ME.map(({ label, href, Icon }) => (
              <li key={label}>
                <a href={href} target="_blank" rel="noopener noreferrer" className={link}>
                  <Icon />
                  {label}
                </a>
              </li>
            ))}
            <li className="flex items-center gap-3">
              <a href={`mailto:${EMAIL}`} className={link}>
                <MailIcon />
                Email
              </a>
              <button type="button" onClick={() => { navigator.clipboard?.writeText(EMAIL); setCopied(true); setTimeout(() => setCopied(false), 1600); }} className="rounded-full border border-line px-2.5 py-0.5 text-[12px] text-mute transition hover:border-accent hover:text-text">
                {copied ? 'Copied' : 'Copy'}
              </button>
            </li>
          </ul>
        </div>

        {app ? null : <div>
          <h2 className="text-[13px] font-medium text-faint">Mochi</h2>
          <ul className="mt-3 space-y-1">
            {MOCHI.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={link}>{l.label}</Link>
              </li>
            ))}
          </ul>
        </div>}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line pt-6 text-[13px] text-faint">
        <span>Free and open source under the MIT licence.</span>
        <nav aria-label="Policies" className="flex flex-wrap gap-x-5 gap-y-2">
          {SMALL.map((l) => (
            <Link key={l.href} href={l.href} className="transition hover:text-soft">{l.label}</Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
