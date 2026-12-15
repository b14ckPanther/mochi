'use client';
import { useState } from 'react';
import { CodeIcon, GitHubIcon, GlobeIcon, LinkedInIcon, MailIcon } from './icons';

const LINKS = [
  { label: 'Portfolio', href: 'https://zangeel.dev', Icon: GlobeIcon },
  { label: 'GitHub', href: 'https://github.com/b14ckPanther', Icon: GitHubIcon },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/nouraldenmousa/', Icon: LinkedInIcon },
  { label: 'Source', href: 'https://github.com/b14ckPanther/mochi', Icon: CodeIcon },
];
const POLICIES = [
  { label: 'Plans', href: '/plans' },
  { label: 'Terms', href: '/terms' },
  { label: 'Privacy', href: '/privacy' },
  { label: 'Accessibility', href: '/accessibility' },
];
const EMAIL = 'nouraldenmousa.is@gmail.com';

export default function Footer() {
  const [copied, setCopied] = useState(false);
  return (
    <footer className="mt-24 border-t border-line pt-8 pb-10 text-[13.5px] text-mute">
      <div className="flex flex-wrap items-baseline justify-between gap-6">
        <div>
          <div className="text-text">Built by <a href="https://zangeel.dev" target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-4 transition hover:text-accent hover:decoration-accent">Nour Alden Mousa</a></div>
          <div className="mt-1 max-w-[460px] leading-relaxed">Free and open source, for anyone getting ready for a coding assessment. Mochi and every problem here are original.</div>
        </div>
        <nav className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {LINKS.map(({ label, href, Icon }) => <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 transition hover:text-accent"><Icon />{label}</a>)}
          <a href={`mailto:${EMAIL}`} className="inline-flex items-center gap-2 transition hover:text-accent"><MailIcon />Email</a>
          <button onClick={() => { navigator.clipboard?.writeText(EMAIL); setCopied(true); setTimeout(() => setCopied(false), 1600); }} className="font-mono text-[12px] text-faint transition hover:text-text cursor-pointer">{copied ? 'copied' : 'copy email'}</button>
          {POLICIES.map((l) => <a key={l.href} href={l.href} className="transition hover:text-accent">{l.label}</a>)}
        </nav>
      </div>
    </footer>
  );
}
