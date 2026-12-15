'use client';

/**
 * The credits. Mochi has run off with the maker's name, balanced on its sprout, and a small
 * figure in a hoodie is chasing it up and down the bottom of the screen. Mochi hops away from the
 * figure and from the visitor's pointer until it is out of breath or somebody catches it (a click,
 * a tap, or the button). Then the name drops back into place.
 *
 * The name is a real link the whole time, in its place and in the tab order: only its ink is
 * missing while Mochi has it. Focusing any link here ends the chase. With reduced motion, or with
 * no 3D scene, there is no chase at all: the name is simply there.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { clamp } from './film';
import { sound } from './sound';
import { lp } from './store';

const PORTFOLIO = 'https://zangeel.dev';
const NAME = 'Nour Alden Mousa';
const LO = 0.13;
const HI = 0.87;

type Phase = 'still' | 'chase' | 'caught';
type Pose = 'run' | 'skid' | 'catch' | 'phew' | 'idle';

/** The maker, as a toy: a hoodie, a laptop under one arm, and no face at all. */
function Figure() {
  return (
    <svg viewBox="0 0 72 96" aria-hidden="true">
      <defs>
        <clipPath id="lp-fig-hood-clip">
          <path d="M21 23C21 11 28 4 38 4s15 6 15 15c0 10-6 16-15 16-8 0-13-2-17-6z" />
        </clipPath>
      </defs>
      <g className="lp-fig-all">
        <g className="lp-fig-leg lp-fig-leg--b">
          <path d="M33 60v22" />
          <path className="lp-fig-shoe" d="M31 85h10" />
        </g>
        <g className="lp-fig-arm lp-fig-arm--b">
          <path d="M31 40l-9 13" />
        </g>
        <g className="lp-fig-leg lp-fig-leg--a">
          <path d="M39 60v22" />
          <path className="lp-fig-shoe" d="M37 85h10" />
        </g>
        <path className="lp-fig-body" d="M24 44c0-9 5-14 12-14s12 5 12 14v15c0 3-2 5-5 5H29c-3 0-5-2-5-5z" />
        <path className="lp-fig-pocket" d="M30 55c1 3 3 4 6 4s5-1 6-4" />
        <path className="lp-fig-hood" d="M21 23C21 11 28 4 38 4s15 6 15 15c0 10-6 16-15 16-8 0-13-2-17-6z" />
        <ellipse className="lp-fig-void" cx="47.5" cy="19.5" rx="7.6" ry="10.5" clipPath="url(#lp-fig-hood-clip)" />
        <path className="lp-fig-cord" d="M43 33v8M47 32v6" />
        <g className="lp-fig-arm lp-fig-arm--a">
          <path d="M40 41l7 11" />
          <g className="lp-fig-laptop">
            <rect x="38" y="47" width="21" height="14" rx="2.4" />
            <path d="M48.5 50.4v7.2M45.4 52.2l6.2 3.6M45.4 55.8l6.2-3.6" />
          </g>
        </g>
      </g>
      <g className="lp-fig-dust">
        <circle cx="14" cy="86" r="3.2" />
        <circle cx="7" cy="82" r="2.2" />
        <circle cx="19" cy="80" r="1.6" />
      </g>
      <g className="lp-fig-puff">
        <path d="M58 20c3-1 5 0 6 2M60 27c3 0 5 1 6 3" />
      </g>
    </svg>
  );
}

export default function Maker({ live }: { live: boolean }) {
  const root = useRef<HTMLElement>(null);
  const fig = useRef<HTMLDivElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  const name = useRef<HTMLAnchorElement>(null);
  const [phase, setPhase] = useState<Phase>('still');
  const [tired, setTired] = useState(false);
  const [by, setBy] = useState<'you' | 'nour' | null>(null);
  /** false while Mochi has the name: the letters on the page are only an outline */
  const [ink, setInk] = useState(true);
  const phaseRef = useRef<Phase>('still');
  phaseRef.current = phase;
  const st = useRef({ started: false, t: 0, fx: 0, dir: 1, pose: 'run' as Pose, x: 0.74, dodges: 0, cool: 0, tired: false, skid: 0, pokes: 0, px: -9999, py: -9999, whoosh: 0, seen: false, timers: [] as number[] });

  // the chase only exists where there is a scene to run it in, and motion is welcome
  useEffect(() => {
    if (!live) {
      setPhase('still');
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pick = () => {
      if (mq.matches) {
        setPhase('still');
        setInk(true);
      } else if (phaseRef.current === 'still') {
        setPhase('chase');
        setInk(false);
      }
    };
    pick();
    mq.addEventListener('change', pick);
    return () => mq.removeEventListener('change', pick);
  }, [live]);

  const pose = (p: Pose) => {
    st.current.pose = p;
    if (fig.current) fig.current.dataset.pose = p;
  };

  const caught = useCallback((who: 'you' | 'nour', quick = false) => {
    if (phaseRef.current !== 'chase') return;
    const s = st.current;
    phaseRef.current = 'caught';
    setPhase('caught');
    setBy(who);
    setTired(false);
    s.tired = true;
    lp.chase.x = s.x;
    const el = plate.current;
    const target = name.current;
    const after = (ms: number, fn: () => void) => s.timers.push(window.setTimeout(fn, ms));
    if (quick || !el || !target || !s.seen) {
      // nobody is watching: no show, the name is simply back
      setInk(true);
      lp.chase.mood = null;
      pose('idle');
      return;
    }
    lp.chase.mood = 'nervous';
    pose('catch');
    sound('poke', 0.8);
    after(380, () => {
      // the name flies home: from Mochi's sprout to its place on the page
      const a = el.getBoundingClientRect();
      const b = target.getBoundingClientRect();
      const k = Math.min(b.width / Math.max(1, a.width), 6);
      const dx = b.left + b.width / 2 - (a.left + a.width / 2);
      const dy = b.top + b.height / 2 - (a.top + a.height / 2);
      const from = el.style.transform;
      const fly = el.animate(
        [
          { transform: from, opacity: 1 },
          { transform: `${from} translate3d(${dx * 0.45}px, ${dy * 0.45 - 70}px, 0) scale(${1 + (k - 1) * 0.4}) rotate(-7deg)`, opacity: 1, offset: 0.5 },
          { transform: `${from} translate3d(${dx}px, ${dy}px, 0) scale(${k})`, opacity: 0.2 },
        ],
        { duration: 560, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', fill: 'forwards' },
      );
      sound('whoosh', 0.35, 1.3);
      fly.onfinish = () => {
        setInk(true);
        fly.cancel();
        sound('click', 0.9, 0.55);
      };
    });
    after(1150, () => {
      lp.chase.mood = 'laugh';
      sound('giggle', 0.7);
      pose('phew');
    });
    after(3000, () => (lp.chase.mood = 'happy'));
    after(4300, () => {
      lp.chase.mood = null;
      pose('idle');
    });
  }, []);

  const again = () => {
    const s = st.current;
    s.timers.forEach((t) => window.clearTimeout(t));
    s.timers = [];
    s.dodges = 0;
    s.t = 0;
    s.tired = false;
    s.cool = 0.8;
    s.pokes = lp.did.poke;
    setInk(false);
    lp.chase.mood = null;
    pose('run');
    setBy(null);
    setTired(false);
    phaseRef.current = 'chase';
    setPhase('chase');
  };

  useEffect(() => {
    const el = root.current;
    const f = fig.current;
    const pl = plate.current;
    if (!el || !f || !live) {
      lp.chase.on = false;
      lp.chase.mood = null;
      return;
    }
    const s = st.current;
    let raf = 0;
    let prev = performance.now();
    s.pokes = lp.did.poke;

    const move = (e: PointerEvent) => {
      s.px = e.pointerType === 'touch' ? -9999 : e.clientX;
      s.py = e.clientY;
    };
    const onDeed = () => {
      // a poke that lands is a catch
      if (lp.did.poke > s.pokes && phaseRef.current === 'chase' && lp.chase.on) caught('you');
      s.pokes = lp.did.poke;
    };
    window.addEventListener('pointermove', move, { passive: true });
    lp.listeners.add(onDeed);

    const dodge = (from: number, vw: number, mochi: number) => {
      const flee = mochi >= from ? 1 : -1;
      let to = s.x + flee * 0.27;
      // cornered: over the top of whoever is chasing, to the other side
      if (to < LO || to > HI) to = clamp(from / vw - flee * 0.36, LO, HI);
      if (Math.abs(to - s.x) < 0.16) to = s.x > 0.5 ? LO + 0.06 : HI - 0.06;
      s.x = to;
      lp.chase.x = to;
      s.dodges += 1;
      s.cool = 0.72;
      if (s.dodges % 2 === 1) sound('whoosh', 0.28, 1.15);
      if (s.dodges >= 6 && !s.tired) {
        s.tired = true;
        setTired(true);
        lp.chase.mood = 'nervous';
      }
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const vw = window.innerWidth;
      const here = lp.after > 3.56 && lp.after < 4.44 && !lp.exit;
      el.dataset.here = String(here);
      const still = phaseRef.current === 'still';
      lp.chase.on = here && !still;
      if (still) {
        // no chase: the two of them simply stand together
        if (!here) return;
        const h0 = lp.unit * 1.8;
        f.dataset.pose = 'idle';
        f.style.width = `${(h0 * 0.75).toFixed(1)}px`;
        f.style.height = `${h0.toFixed(1)}px`;
        f.style.transform = `translate3d(${(lp.footX - lp.unit * 1.45 - h0 * 0.375).toFixed(1)}px, ${(lp.footY - h0 * 0.92).toFixed(1)}px, 0)`;
        return;
      }
      if (!here) {
        // scrolled away mid-chase: it stops being a show
        if (lp.after > 4.6 && phaseRef.current === 'chase' && s.started) caught('nour', true);
        return;
      }
      s.seen = true;
      const unit = lp.unit;
      const mochi = lp.footX;
      const h = unit * 1.8;
      const w = h * 0.75;
      if (!s.started) {
        s.started = true;
        s.fx = -w;
        s.x = lp.chase.x = lp.layout === 'phone' ? 0.7 : 0.74;
        f.dataset.pose = 'run';
      }
      const chasing = phaseRef.current === 'chase';

      if (chasing) {
        s.t += dt;
        s.cool -= dt;
        if (s.t > 13 && !s.tired) {
          s.tired = true;
          setTired(true);
          lp.chase.mood = 'nervous';
        }
        const gap = mochi - s.fx;
        const speed = clamp(vw * 0.3, 230, 520) * (s.tired ? 0.55 : 1);
        if (s.skid > 0) {
          s.skid -= dt;
          s.fx += s.dir * speed * 0.55 * dt * Math.max(0, s.skid / 0.34);
          if (s.skid <= 0) pose('run');
        } else {
          const dir = gap >= 0 ? 1 : -1;
          if (dir !== s.dir && Math.abs(gap) > unit * 0.5) {
            // it went over their head: a skid, then round and after it again
            s.skid = 0.34;
            pose('skid');
            window.setTimeout(() => (s.dir = dir), 300);
          } else s.fx += s.dir * speed * dt;
        }
        s.fx = clamp(s.fx, -w, vw + w);
        const close = Math.abs(mochi - s.fx);
        if (s.tired) {
          if (close < unit * 1.05) caught('nour');
        } else if (s.cool <= 0) {
          if (close < unit * 1.5) dodge(s.fx, vw, mochi);
          else if (Math.abs(s.px - mochi) < unit * 1.25 && Math.abs(s.py - (lp.footY - unit * 0.7)) < unit * 1.5) dodge(s.px, vw, mochi);
        }
        lp.chase.look = s.fx < mochi ? -1 : 1;
      } else {
        // caught: the figure stands beside Mochi and gets its breath back
        const side = s.fx <= mochi ? -1 : 1;
        const rest = mochi + side * unit * 1.45;
        s.fx += (rest - s.fx) * (1 - Math.exp(-dt * 6));
        s.dir = -side;
        lp.chase.look = s.pose === 'idle' ? 0 : side;
      }

      f.style.width = `${w.toFixed(1)}px`;
      f.style.height = `${h.toFixed(1)}px`;
      f.style.transform = `translate3d(${(s.fx - w / 2).toFixed(1)}px, ${(lp.footY - h * 0.92).toFixed(1)}px, 0) scaleX(${s.dir})`;
      // the name rides on the sprout
      if (!pl) return;
      const lean = clamp((lp.starX - mochi) / unit, -0.5, 0.5);
      pl.style.fontSize = `${clamp(unit * 0.2, 13, 30).toFixed(1)}px`;
      pl.style.transform = `translate3d(${lp.starX.toFixed(1)}px, ${(lp.starY - unit * 0.2).toFixed(1)}px, 0) translate(-50%, -100%) rotate(${(lean * 26 + Math.sin(now / 240) * 2.2).toFixed(2)}deg)`;
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      lp.listeners.delete(onDeed);
      s.timers.forEach((t) => window.clearTimeout(t));
      s.timers = [];
      lp.chase.on = false;
      lp.chase.mood = null;
    };
  }, [live, caught]);

  const settle = () => caught('you', !st.current.seen);

  return (
    <section ref={root} id="lp-maker" className="lp-maker" data-phase={phase} data-ink={ink ? 'in' : 'out'} onFocusCapture={(e) => (e.target as HTMLElement).tagName === 'A' && settle()}>
      <div className="lp-maker-in">
        <p className="lp-maker-by">Made by</p>
        <a ref={name} className="lp-maker-name" href={PORTFOLIO} target="_blank" rel="noopener noreferrer">
          {NAME}
        </a>
        <p className="lp-maker-bio">Nour is a software developer who builds web apps. They made Mochi for their own practice, then cleaned it up so anyone can use it. The rest of their work is on their portfolio.</p>
        <ul className="lp-maker-links">
          <li>
            <a href={PORTFOLIO} target="_blank" rel="noopener noreferrer">
              Portfolio
            </a>
          </li>
          <li>
            <a href="https://github.com/b14ckPanther" target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          </li>
          <li>
            <a href="https://www.linkedin.com/in/nouraldenmousa/" target="_blank" rel="noopener noreferrer">
              LinkedIn
            </a>
          </li>
          <li>
            <a href="mailto:nouraldenmousa.is@gmail.com">nouraldenmousa.is@gmail.com</a>
          </li>
        </ul>
        {live && phase === 'still' ? <p className="lp-chase-note">Mochi usually runs off with this name. Today it is behaving.</p> : null}
        {phase !== 'still' ? (
          <p className="lp-chase-note" aria-live="polite">
            {phase === 'chase' ? (
              <>
                <span>{tired ? 'It is out of breath. Now is the moment.' : 'Mochi has run off with the name again. Help Nour corner it.'}</span>{' '}
                <button type="button" className="lp-tuck" onClick={() => caught('you')}>
                  Catch Mochi
                </button>
              </>
            ) : (
              <>
                <span>{by === 'you' ? 'Caught. Thank you. It does this to everyone.' : 'Nour got it back. It does this to everyone.'}</span>{' '}
                <button type="button" className="lp-tuck" onClick={again}>
                  Let it run off again
                </button>
              </>
            )}
          </p>
        ) : null}
      </div>
      {live ? (
        <>
          <div ref={plate} className="lp-plate" aria-hidden="true">
            {NAME}
          </div>
          <div ref={fig} className="lp-fig" data-pose="idle" aria-hidden="true">
            <Figure />
          </div>
        </>
      ) : null}
    </section>
  );
}
