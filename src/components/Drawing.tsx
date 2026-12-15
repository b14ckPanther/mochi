'use client';
import { useEffect, useRef, useState } from 'react';
import { play } from '@/lib/sfx';

let ready: Promise<typeof import('mermaid')['default']> | null = null;
function mermaid() {
  ready ??= import('mermaid').then((m) => {
    m.default.initialize({
      startOnLoad: false, securityLevel: 'strict', theme: 'base', fontFamily: 'Ubuntu, system-ui, sans-serif',
      themeVariables: {
        background: 'transparent', primaryColor: '#1d1917', primaryBorderColor: '#d97757', primaryTextColor: '#f2e9dd',
        lineColor: '#bfb3a8', secondaryColor: '#17181a', tertiaryColor: '#141415', fontSize: '15px',
        clusterBkg: '#121112', clusterBorder: '#34302f', edgeLabelBackground: '#080809', nodeTextColor: '#f2e9dd',
      },
      flowchart: { curve: 'basis', padding: 12, htmlLabels: false }, sequence: { useMaxWidth: true },
    });
    return m.default;
  });
  return ready;
}

let uid = 0;
/** A diagram Mochi draws in front of you: every line and box is traced in, one after another. */
export default function Drawing({ code, title }: { code: string; title?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [err, setErr] = useState<string | null>(null);
  const [big, setBig] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const m = await mermaid();
        const { svg } = await m.render(`mochi-draw-${++uid}`, code);
        if (cancelled || !box.current) return;
        box.current.innerHTML = svg;
        const el = box.current.querySelector('svg'); if (!el) return;
        el.removeAttribute('height'); el.style.height = 'auto';
        // never shrink text below readable: wide drawings scroll sideways instead
        const vb = el.viewBox?.baseVal; el.style.maxWidth = 'none'; el.style.width = vb && vb.width ? `${Math.max(vb.width, 0)}px` : '100%'; el.style.minWidth = '100%';
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        // trace strokes in document order, then let fills and labels appear behind the pen
        const strokes = [...el.querySelectorAll<SVGGeometryElement>('path, line, polyline, polygon, rect, circle, ellipse')];
        let t = 0;
        strokes.forEach((s) => {
          let len = 0; try { len = s.getTotalLength(); } catch { /* not measurable */ }
          if (!len || !isFinite(len)) return;
          const dur = Math.min(0.9, 0.25 + len / 900);
          s.style.strokeDasharray = `${len}`; s.style.strokeDashoffset = `${len}`;
          s.style.fillOpacity = '0';
          s.style.transition = `stroke-dashoffset ${dur}s cubic-bezier(.6,.05,.3,1) ${t}s, fill-opacity .35s ease ${t + dur * 0.7}s`;
          t += dur * 0.45;
        });
        el.querySelectorAll<SVGElement>('text, foreignObject, .label').forEach((l, i) => {
          l.style.opacity = '0'; l.style.transition = `opacity .3s ease ${Math.min(t, 0.25 + i * 0.12)}s`;
        });
        requestAnimationFrame(() => requestAnimationFrame(() => {
          strokes.forEach((s) => { s.style.strokeDashoffset = '0'; s.style.fillOpacity = ''; });
          el.querySelectorAll<SVGElement>('text, foreignObject, .label').forEach((l) => { l.style.opacity = '1'; });
        }));
        play('whoosh');
      } catch (e) {
        if (!cancelled) setErr(e instanceof Error ? e.message.split('\n')[0] : 'This drawing has a syntax error.');
      }
    })();
    return () => { cancelled = true; };
  }, [code]);

  return (
    <figure className={`rise well overflow-hidden ${big ? 'fixed inset-6 z-[150] flex flex-col !bg-[#0a0a0b] shadow-[0_40px_120px_rgba(0,0,0,.85)]' : ''}`}>
      <figcaption className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5 text-[13px] text-soft">
        <span className="flex min-w-0 items-center gap-2 truncate"><span className="glow-dot !h-1.5 !w-1.5" />{title || 'Mochi drew this'}</span>
        <button onClick={() => setBig((b) => !b)} className="btn btn-ghost btn-xs !py-1">{big ? 'Close' : 'Enlarge'}</button>
      </figcaption>
      {err ? <pre className="whitespace-pre-wrap p-4 font-mono text-[12.5px] text-mute">{code}</pre>
        : <div ref={box} className={`mochi-drawing overflow-auto p-4 ${big ? 'flex-1 [&_svg]:max-h-full' : ''}`} role="img" aria-label={title || 'Diagram'} />}
    </figure>
  );
}
