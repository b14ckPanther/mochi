'use client';

/**
 * The credits. When the section comes into view Mochi takes a big breath and sneezes the maker's
 * name onto the page: the letters burst out of it and tumble into place. About a second and a half.
 *
 * The name is a real link the whole time, in its place and in the tab order. With reduced motion,
 * or with no 3D scene, there is no flip: the name is simply there.
 */
import { GitHubIcon, GlobeIcon, LinkedInIcon, MailIcon } from '@/components/icons';
import { useEffect, useRef, useState } from 'react';
import { lp } from './store';

const PORTFOLIO = 'https://zangeel.dev';
const NAME = 'Nour Alden Mousa';

type Phase = 'still' | 'waiting' | 'flipping' | 'done';

export default function Maker({ live }: { live: boolean }) {
  const root = useRef<HTMLElement>(null);
  const name = useRef<HTMLAnchorElement>(null);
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
    setPhase('flipping');
  };

  useEffect(() => {
    if (!live) return;
    const el = root.current, n = name.current;
    if (!el || !n) return;
    // ACHOO: every letter leaves Mochi's mouth and tumbles to its place, the first ones first
    const burst = () => {
      const letters = Array.from(n.querySelectorAll<HTMLElement>('.lp-ch'));
      const mx = lp.footX, my = lp.footY - lp.unit * 0.42;
      setPhase('done');
      letters.forEach((c, i) => {
        const r = c.getBoundingClientRect();
        const dx = mx - (r.left + r.width / 2), dy = my - (r.top + r.height / 2);
        const spin = (Math.random() - 0.5) * 540;
        const lift = 120 + Math.random() * 160;
        c.animate(
          [
            { transform: `translate(${dx}px, ${dy}px) scale(0.15) rotate(${spin}deg)`, opacity: 0 },
            { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - lift}px) scale(1.25) rotate(${spin * 0.3}deg)`, opacity: 1, offset: 0.55 },
            { transform: 'translate(0, 0) scale(0.92) rotate(0deg)', opacity: 1, offset: 0.86 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: 620, delay: i * 22, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'backwards' },
        );
      });
    };
    let raf = 0;
    let landedSeen = lp.flip.landed;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const here = lp.after > 3.7 && lp.after < 4.35 && !lp.exit;
      el.dataset.here = String(here);
      if (phaseRef.current === 'waiting' && here && lp.lights > 0.3) flip();
      const f = lp.flip;
      if (f.landed !== landedSeen) {
        landedSeen = f.landed;
        if (phaseRef.current === 'flipping') burst();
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
        <a ref={name} className="lp-maker-name" href={PORTFOLIO} target="_blank" rel="noopener noreferrer"  aria-label={NAME}>
          {NAME.split('').map((ch, i) => (
            <span key={i} className="lp-ch" aria-hidden="true">{ch === ' ' ? '\u00a0' : ch}</span>
          ))}
        </a>
        <p className="lp-maker-bio">I build web apps. I made Mochi for my own interview practice, then cleaned it up so anyone can use it. The rest of my work is on my portfolio.</p>
        <ul className="lp-maker-links">
          <li><a href={PORTFOLIO} target="_blank" rel="noopener noreferrer"><GlobeIcon />Portfolio</a></li>
          <li><a href="https://github.com/b14ckPanther" target="_blank" rel="noopener noreferrer"><GitHubIcon />GitHub</a></li>
          <li><a href="https://www.linkedin.com/in/nouraldenmousa/" target="_blank" rel="noopener noreferrer"><LinkedInIcon />LinkedIn</a></li>
          <li><a href="mailto:nouraldenmousa.is@gmail.com"><MailIcon />nouraldenmousa.is@gmail.com</a></li>
        </ul>
        {phase === 'done' ? (
          <p className="lp-chase-note" aria-live="polite">
            <span>Bless you, Mochi.</span>{' '}
            <button type="button" className="lp-tuck" onClick={flip}>Again</button>
          </p>
        ) : null}
      </div>
    </section>
  );
}
