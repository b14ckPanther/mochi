'use client';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

export function Btn({ tone = 'plain', size = 'md', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'plain' | 'primary' | 'ghost'; size?: 'sm' | 'md' }) {
  const t = tone === 'primary'
    ? 'bg-accent text-[#1a0d08] hover:brightness-110 border-accent'
    : tone === 'ghost' ? 'bg-transparent border-transparent text-mute hover:text-text' : 'bg-raise border-line text-text hover:border-[#3a3a3d]';
  const s = size === 'sm' ? 'px-3 py-1.5 text-[13px] rounded-lg' : 'px-4 py-2.5 text-[14.5px] rounded-xl';
  return <button {...p} className={`inline-flex items-center gap-2 border font-medium transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${t} ${s} ${className}`} />;
}
export function Kicker({ children }: { children: ReactNode }) {
  return <div className="text-[12px] tracking-[0.18em] uppercase text-mute mb-3">{children}</div>;
}
export function H1({ children }: { children: ReactNode }) {
  return <h1 className="font-display font-extrabold text-[44px] leading-[1.02] tracking-[-0.015em] mb-4">{children}</h1>;
}
export function H2({ children }: { children: ReactNode }) {
  return <h2 className="font-display font-bold text-[24px] leading-tight mt-12 mb-4">{children}</h2>;
}
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-panel p-6 ${className}`}>{children}</div>;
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
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-[3px] text-[12.5px] font-medium leading-none ${x.cls} ${className}`}>{x.label}</span>;
}
/** Difficulty plus the closest real LeetCode problem, shown above a question. */
export function DifficultyRow({ d, like }: { d: string; like?: { n: number; title: string; slug: string } }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3 text-[13.5px] text-mute">
      <Difficulty d={d} />
      {like && <a href={`https://leetcode.com/problems/${like.slug}/`} target="_blank" rel="noopener noreferrer" className="transition hover:text-text">Same difficulty as LeetCode {like.n}. {like.title}</a>}
    </div>
  );
}
