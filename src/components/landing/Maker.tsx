'use client';

/**
 * The credits. When the section comes into view Mochi crouches and throws a backflip. At the top
 * time all but stops, the camera swings round, and the sprout's light paints the maker's name
 * across the page like a long exposure. Then time snaps back, Mochi lands, and the name burns in.
 *
 * The name is a real link the whole time, in its place and in the tab order. With reduced motion,
 * or with no 3D scene, there is no flip: the name is simply there.
 */
import { useEffect, useRef, useState } from 'react';
import { lp } from './store';

const PORTFOLIO = 'https://zangeel.dev';
const NAME = 'Nour Alden Mousa';

type Phase = 'still' | 'waiting' | 'flipping' | 'done';

export default function Maker({ live }: { live: boolean }) {
  const root = useRef<HTMLElement>(null);
  const name = useRef<HTMLAnchorElement>(null);
  const beam = useRef<SVGSVGElement>(null);
  const [phase, setPhase] = useState<Phase>('still');
  const phaseRef = useRef<Phase>('still');
  phaseRef.current = phase;

  // the flip only exists where there is a scene to do it in, and motion is welcome
  useEffect(() => {
    if (!live) return setPhase('still');
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pick = () => setPhase(mq.matches ? 'still' : (p) => (p === 'still' ? 'waiting' : p));
    pick();
    mq.addEventListener('change', pick);
    return () => mq.removeEventListener('change', pick);
  }, [live]);

  const flip = () => {
    lp.flip.at = performance.now();
    lp.flip.paint = 0;
    setPhase('flipping');
  };

  useEffect(() => {
    if (!live) return;
    const el = root.current, n = name.current, svg = beam.current;
    if (!el || !n || !svg) return;
    const line = svg.querySelector('line')!, head = svg.querySelector('circle')!;
    let raf = 0;
    let landedSeen = lp.flip.landed;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const here = lp.after > 3.7 && lp.after < 4.35 && !lp.exit;
      el.dataset.here = String(here);
      if (phaseRef.current === 'waiting' && here && lp.lights > 0.5) flip();
      const f = lp.flip;
      // the painted part of the name, left to right
      el.style.setProperty('--paint', String(f.paint));
      el.style.setProperty('--bullet', String(f.bullet));
      const drawing = f.tau >= 0 && f.paint > 0 && f.paint < 1;
      svg.style.opacity = drawing ? '1' : '0';
      if (drawing) {
        const r = n.getBoundingClientRect();
        const x = r.left + r.width * f.paint;
        const y = r.top + r.height * (0.52 + Math.sin(f.paint * 40) * 0.12);
        line.setAttribute('x1', lp.starX.toFixed(1));
        line.setAttribute('y1', lp.starY.toFixed(1));
        line.setAttribute('x2', x.toFixed(1));
        line.setAttribute('y2', y.toFixed(1));
        head.setAttribute('cx', x.toFixed(1));
        head.setAttribute('cy', y.toFixed(1));
      }
      if (f.landed !== landedSeen) {
        landedSeen = f.landed;
        if (phaseRef.current === 'flipping') setPhase('done');
      }
      // scrolled away mid-flip: the name is simply there
      if (!here && phaseRef.current === 'flipping' && f.tau < 0) setPhase('done');
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [live]);

  return (
    <section ref={root} id="lp-maker" className="lp-maker" data-phase={phase}>
      <div className="lp-maker-in">
        <p className="lp-maker-by">Made by</p>
        <a ref={name} className="lp-maker-name" href={PORTFOLIO} target="_blank" rel="noopener noreferrer" data-text={NAME}>
          {NAME}
        </a>
        <p className="lp-maker-bio">I build web apps. I made Mochi for my own interview practice, then cleaned it up so anyone can use it. The rest of my work is on my portfolio.</p>
        <ul className="lp-maker-links">
          <li><a href={PORTFOLIO} target="_blank" rel="noopener noreferrer">Portfolio</a></li>
          <li><a href="https://github.com/b14ckPanther" target="_blank" rel="noopener noreferrer">GitHub</a></li>
          <li><a href="https://www.linkedin.com/in/nouraldenmousa/" target="_blank" rel="noopener noreferrer">LinkedIn</a></li>
          <li><a href="mailto:nouraldenmousa.is@gmail.com">nouraldenmousa.is@gmail.com</a></li>
        </ul>
        {phase === 'done' ? (
          <p className="lp-chase-note" aria-live="polite">
            <span>Mochi signed it for me.</span>{' '}
            <button type="button" className="lp-tuck" onClick={flip}>Again</button>
          </p>
        ) : null}
      </div>
      {live ? (
        <svg ref={beam} className="lp-beam" aria-hidden="true">
          <defs>
            <linearGradient id="lp-beam-g" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#ffd3ad" />
              <stop offset="1" stopColor="#ff8a4c" />
            </linearGradient>
          </defs>
          <line stroke="url(#lp-beam-g)" />
          <circle r="7" />
        </svg>
      ) : null}
    </section>
  );
}
