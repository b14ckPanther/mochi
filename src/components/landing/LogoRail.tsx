'use client';

/**
 * Two belts of company marks that pass behind Mochi, one each way. They are drawn in one muted
 * tone from the files in /public/logos (as CSS masks, so no brand colour survives), brightest
 * where Mochi's light is and gone at the edges of the screen.
 *
 * The belts sit under the 3D canvas, so the pointer never reaches them directly: the mark under
 * the pointer is found by asking the document what is at that point. The belts rest while the
 * pointer is over them, and one button stops and starts them for everyone else (WCAG 2.2.2).
 * With reduced motion nothing moves: the marks are laid out as one still wall.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { LOGOS, type Logo } from './logos';

// alternate, so each belt has a mix of the two groups
const ROWS: Logo[][] = [LOGOS.filter((_, i) => i % 2 === 0), LOGOS.filter((_, i) => i % 2 === 1)];

function Mark({ logo, echo }: { logo: Logo; echo: boolean }) {
  if (!logo.slug || !logo.w || !logo.h) {
    return (
      <span className="lp-logo lp-logo--text" role={echo ? undefined : 'img'} aria-label={echo ? undefined : logo.name}>
        <span aria-hidden="true">{logo.name}</span>
      </span>
    );
  }
  const ratio = logo.w / logo.h;
  // equal presence rather than equal height: a wide wordmark is set lower than a square mark
  const height = Math.max(0.42, Math.min(1, 1 / Math.pow(ratio, 0.46)));
  const style = { ['--src' as string]: `url(/logos/${logo.slug}.svg)`, ['--k' as string]: height.toFixed(3), aspectRatio: `${logo.w} / ${logo.h}` } as CSSProperties;
  return <span className="lp-logo" style={style} role={echo ? undefined : 'img'} aria-label={echo ? undefined : logo.name} title={echo ? undefined : logo.name} />;
}

export default function LogoRail() {
  const ref = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let seen = false;
    let hot: Element | null = null;
    const io = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      el.dataset.seen = String(seen);
    });
    io.observe(el);
    const clear = () => {
      if (hot) hot.removeAttribute('data-hot');
      hot = null;
      setHeld(false);
    };
    const move = (e: PointerEvent) => {
      if (!seen || e.pointerType === 'touch') return;
      const box = el.getBoundingClientRect();
      if (e.clientY < box.top || e.clientY > box.bottom) return clear();
      const under = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.classList.contains('lp-logo')) ?? null;
      if (under !== hot) {
        if (hot) hot.removeAttribute('data-hot');
        hot = under;
        if (hot) hot.setAttribute('data-hot', '');
      }
      setHeld(true);
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('scroll', clear, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener('pointermove', move);
      window.removeEventListener('scroll', clear);
    };
  }, []);

  return (
    <>
      <h2 id="lp-rail-title" className="lp-rail-head">
        Get ready for the coding tests at
      </h2>
      <div ref={ref} className="lp-belts" role="group" aria-labelledby="lp-rail-title" data-paused={paused || held}>
        {ROWS.map((row, r) => (
          <div key={r} className="lp-belt" data-way={r === 0 ? 'left' : 'right'}>
            <ul className="lp-belt-run">
              {row.map((logo) => (
                <li key={logo.name}>
                  <Mark logo={logo} echo={false} />
                </li>
              ))}
            </ul>
            <ul className="lp-belt-run" aria-hidden="true">
              {row.map((logo) => (
                <li key={logo.name}>
                  <Mark logo={logo} echo />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="lp-rail-foot">
        <p>The problems in Mochi are original, built on the patterns these tests lean on. The marks belong to their owners and are here only to name the companies.</p>
        <button type="button" className="lp-rail-pause" aria-pressed={paused} onClick={() => setPaused((v) => !v)}>
          {paused ? 'Let the logos move' : 'Hold the logos still'}
        </button>
      </div>
    </>
  );
}
