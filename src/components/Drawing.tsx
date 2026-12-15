'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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
      flowchart: { curve: 'basis', padding: 6, nodeSpacing: 18, rankSpacing: 26, diagramPadding: 4, wrappingWidth: 110, htmlLabels: false }, sequence: { useMaxWidth: true },
    });
    return m.default;
  });
  return ready;
}

let uid = 0;
/** below this the labels get too small to read in the card */
const MIN_SCALE = 0.7;
/** A diagram Mochi draws in front of you: every line and box is traced in, one after another. */
export default function Drawing({ code, title, maxH = 190 }: { code: string; title?: string; maxH?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [big, setBig] = useState(false);
  const traced = useRef(false);

  useEffect(() => {
    let cancelled = false; traced.current = false; setSvg(null); setErr(null);
    mermaid().then((m) => m.render(`mochi-draw-${++uid}`, code)).then(({ svg }) => { if (!cancelled) setSvg(svg); })
      .catch((e) => { if (!cancelled) setErr(e instanceof Error ? e.message.split('\n')[0] : 'This drawing has a syntax error.'); });
    return () => { cancelled = true; };
  }, [code]);

  // scale the whole drawing to the space it has: never past its natural size in the card
  // (up to twice that when enlarged), so it never shows as a zoomed-in fragment. It always fits
  // the width; a drawing too tall to read at that height keeps readable text and scrolls inside
  // its small card instead (Enlarge shows all of it).
  const fit = () => {
    const b = box.current, el = b?.querySelector('svg'); const vb = el?.viewBox?.baseVal;
    if (!b || !el || !vb || !vb.width || !vb.height) return;
    const cs = getComputedStyle(b);
    const w = b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const h = (big ? b.clientHeight : maxH) - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const byW = w / vb.width, byH = h / vb.height;
    const k = Math.max(0.1, big ? Math.min(2, byW, byH) : Math.min(1, byW, Math.max(byH, MIN_SCALE)));
    el.removeAttribute('width'); el.removeAttribute('height');
    el.style.maxWidth = 'none'; el.style.width = `${Math.floor(vb.width * k)}px`; el.style.height = `${Math.floor(vb.height * k)}px`;
  };
  const fitRef = useRef(fit); fitRef.current = fit;

  useLayoutEffect(() => {
    const b = box.current; if (!b || !svg) return;
    if (!b.querySelector('svg')) b.innerHTML = svg;
    fitRef.current();
    const ro = new ResizeObserver(() => fitRef.current()); ro.observe(b);
    if (!traced.current) { traced.current = true; trace(b.querySelector('svg')); }
    return () => ro.disconnect();
  }, [svg, big]);

  useEffect(() => {
    if (!big) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setBig(false); };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [big]);

  const figure = (
    <figure className={`rise well overflow-hidden ${big ? 'mochi-big fixed inset-6 z-[150] flex flex-col !bg-[#0a0a0b] shadow-[0_40px_120px_rgba(0,0,0,.85)]' : ''}`}>
      <figcaption className="flex items-center justify-between gap-3 border-b border-line px-4 py-2 text-[13px] text-soft">
        <span className="flex min-w-0 items-center gap-2 truncate"><span className="glow-dot !h-1.5 !w-1.5" />{title || 'Mochi drew this'}</span>
        <button onClick={() => setBig((b) => !b)} className="btn btn-ghost btn-xs !py-1">{big ? 'Close' : 'Enlarge'}</button>
      </figcaption>
      {err ? <pre className="max-h-[190px] overflow-auto whitespace-pre-wrap p-4 font-mono text-[12.5px] text-mute">{code}</pre>
        : <div ref={box} key={big ? 'big' : 'card'} className={`mochi-drawing flex justify-center overflow-y-auto overflow-x-hidden p-3 ${big ? 'min-h-0 flex-1 items-center' : ''}`}
            style={big ? undefined : { height: svg ? undefined : 64, maxHeight: maxH }} role="img" aria-label={title || 'Diagram'} />}
    </figure>
  );
  if (!big) return figure;
  // enlarged, it sits over the whole page, outside the panel's clipped and scrolling parents
  return <>
    {createPortal(<><div className="fixed inset-0 z-[149] bg-black/60" onClick={() => setBig(false)} aria-hidden="true" />{figure}</>, document.body)}
    <div className="well grid h-11 place-items-center text-[12.5px] text-mute">{title || 'Drawing'} is enlarged</div>
  </>;
}

/** Trace strokes in document order, then let fills and labels appear behind the pen. */
function trace(el: SVGSVGElement | null) {
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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
  const labels = el.querySelectorAll<SVGElement>('text, foreignObject, .label');
  labels.forEach((l, i) => { l.style.opacity = '0'; l.style.transition = `opacity .3s ease ${Math.min(t, 0.25 + i * 0.12)}s`; });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    strokes.forEach((s) => { s.style.strokeDashoffset = '0'; s.style.fillOpacity = ''; });
    labels.forEach((l) => { l.style.opacity = '1'; });
  }));
  play('whoosh');
}
