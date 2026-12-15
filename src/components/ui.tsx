'use client';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

export function Btn({ tone = 'plain', size = 'md', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'plain' | 'primary' | 'ghost'; size?: 'xs' | 'sm' | 'md' }) {
  const t = tone === 'primary' ? 'btn-primary' : tone === 'ghost' ? 'btn-ghost' : '';
  const s = size === 'sm' ? 'btn-sm' : size === 'xs' ? 'btn-xs' : '';
  return <button {...p} className={`btn ${t} ${s} ${className}`} />;
}
/** The small line above a title: where you are, in plain sentence case. */
export function Kicker({ children }: { children: ReactNode }) {
  return <div className="t-meta mb-4 flex flex-wrap items-center gap-x-2.5 gap-y-1"><Sprout size={13} />{children}</div>;
}
export function H1({ children }: { children: ReactNode }) {
  return <h1 className="t-title mb-6">{children}</h1>;
}
export function H2({ children, n }: { children: ReactNode; n?: number }) {
  return <h2 className="t-section mb-5 mt-16 flex items-baseline gap-3">{n !== undefined && <span className="t-num text-[14px] font-normal tracking-normal text-faint">{String(n).padStart(2, '0')}</span>}<span>{children}</span></h2>;
}
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`sheet p-6 ${className}`}>{children}</div>;
}
const SPROUT = 'M12 2.6v18.8M3.9 7.3l16.2 9.4M3.9 16.7l16.2-9.4';
/** Mochi's sprout, the one light in the app. */
export function Sprout({ size = 18, className = '' }: { size?: number; className?: string }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className={`sprout ${className}`} strokeWidth={3.2}><path d={SPROUT} /></svg>;
}
export function Html({ html, className = '' }: { html: string; className?: string }) {
  return <div className={`prose-t leading-relaxed ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}

const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
/** Small markdown renderer: paragraphs, lists, bold, inline code, fenced code. */
export function mdToHtml(t: string) {
  if ((t.match(/```/g) || []).length % 2) t += '\n```';
  const parts = t.split(/```(\w*)\n?([\s\S]*?)```/);
  let out = '';
  for (let i = 0; i < parts.length; i++) {
    if (i % 3 === 0) {
      const txt = esc(parts[i]).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');
      out += txt.split(/\n{2,}/).map((p) => { p = p.trim(); if (!p) return '';
        if (/^\s*[-*] /.test(p)) return '<ul>' + p.split(/\n/).map((x) => '<li>' + x.replace(/^\s*[-*] /, '') + '</li>').join('') + '</ul>';
        if (/^\d+\. /.test(p)) return '<ol>' + p.split(/\n/).map((x) => '<li>' + x.replace(/^\d+\. /, '') + '</li>').join('') + '</ol>';
        return '<p>' + p.replace(/\n/g, '<br>') + '</p>'; }).join('');
    } else if (i % 3 === 2) out += `<pre data-code="1">${esc(parts[i].replace(/\n$/, ''))}</pre>`;
  }
  return out;
}

const DIFF: Record<string, { label: string; cls: string }> = {
  easy: { label: 'Easy', cls: 'text-[#5fb8a0] bg-[#5fb8a0]/10 border-[#5fb8a0]/25' },
  medium: { label: 'Medium', cls: 'text-[#e2b44f] bg-[#e2b44f]/10 border-[#e2b44f]/25' },
  hard: { label: 'Hard', cls: 'text-[#e8705f] bg-[#e8705f]/10 border-[#e8705f]/25' },
};
const norm = (d: string) => ({ e: 'easy', m: 'medium', med: 'medium', h: 'hard' } as Record<string, string>)[d.toLowerCase()] ?? d.toLowerCase();
/** Difficulty pill, coloured the way LeetCode colours it. */
export function Difficulty({ d, className = '' }: { d: string; className?: string }) {
  const x = DIFF[norm(d)] ?? DIFF.medium;
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-[4px] text-[12.5px] font-medium leading-none ${x.cls} ${className}`}>{x.label}</span>;
}
/** Difficulty plus the closest real LeetCode problem, shown above a question. */
export function DifficultyRow({ d, like }: { d: string; like?: { n: number; title: string; slug: string } }) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-3 text-[13.5px] text-mute">
      <Difficulty d={d} />
      {like && <a href={`https://leetcode.com/problems/${like.slug}/`} target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-4 transition hover:text-text hover:decoration-soft">Same difficulty as LeetCode {like.n}. {like.title}</a>}
    </div>
  );
}
