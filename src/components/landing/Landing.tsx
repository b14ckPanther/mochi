'use client';

/**
 * The landing page: a short film about Mochi, then the credits.
 *
 * Three layers share the screen. Behind the 3D canvas sits the type Mochi stands in front of (its
 * name on the cover, the logo rail later on). The canvas is fixed and holds one continuous take.
 * In front of it is everything that is read or pressed. The first nine screens of scroll are the
 * film: the page does not move, the scroll position drives the camera and the story. After that
 * the page scrolls as a page, with Mochi still standing in it.
 */
import { useSession } from '@/lib/auth-client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Component, useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { FILM_LEN, clamp, lerp, setCover, setEnd, smooth, span } from './film';
import { isMuted, setMuted } from '@/lib/sfx';
import LogoRail from './LogoRail';
import Maker from './Maker';
import { armSound, sound } from './sound';
import { deed, lp, resetStore } from './store';

const Stage = dynamic(() => import('./Stage'), { ssr: false });

const APP = '/learn';
const SOURCE = 'https://github.com/b14ckPanther/mochi';

const LESSONS: [string, string][] = [
  ['Trending products', 'Counting with a dictionary'],
  ['Matching shipments', 'Dictionary of complements'],
  ['Delivery windows', 'Sort, then sweep'],
  ['Load the truck', 'Greedy after sorting'],
  ['Balanced servers', 'Sort and a fixed window'],
  ['Warehouse restock', 'Sliding window'],
  ['Inventory balance', 'Prefix sums and a dictionary'],
  ['Price drop alert', 'Monotonic stack'],
  ['Server speed', 'Binary search on the answer'],
  ['Farthest customer', 'Multi-source BFS on a grid'],
];

const ALSO: [string, string][] = [
  ['Python refresh', 'Ten short drills for hands that have not written a loop in a while.'],
  ['Mock assessment', 'Two problems, 70 minutes, graded the same way as the lessons.'],
  ['Step through', 'Run your own code one line at a time and watch every variable change.'],
  ['Select to explain', 'Highlight any part of your code and Mochi says what it does.'],
  ['Pattern cards', 'One card per lesson, brought back on spaced repetition.'],
  ['Interview kit', 'A complexity cheat sheet and prompts for the behavioural questions.'],
  ['Progress', 'Per-lesson progress, levels and achievements, kept in your browser. No account.'],
  ['Your key', 'Your code runs in the browser. Your Claude API key never leaves your machine.'],
];

/** The film's captions, with the screens of scroll they are on for. */
const CAPTIONS: { from: number; to: number; title: string; body: string }[] = [
  {
    from: 0.98,
    to: 2.36,
    title: 'First it reads the problem with you.',
    body: 'Before anyone writes a line, Mochi asks what pattern you see. Answer in pseudocode, plain English, Hebrew or Arabic. It judges the idea first. The Python comes after.',
  },
  {
    from: 2.44,
    to: 3.46,
    title: 'You write. It stays on the line you are typing.',
    body: 'No interruptions while you think. It speaks up when you run the tests, when you pause after an edit, or when a step has gone quiet for a while.',
  },
  {
    from: 3.54,
    to: 4.46,
    title: 'Graded the way the real test grades.',
    body: 'Two samples you can see, hidden tests you cannot, and one large input on a clock. Two loops over 100,000 shipments give the right answer and still fail.',
  },
  {
    from: 4.54,
    to: 6.5,
    title: 'It plans in comments. You write the code.',
    body: 'One small step at a time, each with a time box. Stuck twice on the same step and it writes a single line and says why. Ask, and it solves the whole thing live in your editor, then hands the keyboard back so you can type it again from memory.',
  },
  {
    from: 6.58,
    to: 7.34,
    title: 'Twelve of twelve.',
    body: 'Then you explain it the way you would in an interview: what it does, how long it takes, and how much memory it needs.',
  },
];
const QUIRKS_FROM = 7.5;

/** Where the film rests when motion is reduced: one still per beat. */
const still = (s: number) => (s < 0.6 ? 0 : s < 2.4 ? 2.2 : s < 3.5 ? 3.4 : s < 4.5 ? 4.4 : s < 6.54 ? 6.5 : s < 7.42 ? 7.22 : 8.3);

/** A crash in the scene is not the page's crash: the page carries on without it. */
class Guard extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

type Mode = 'wait' | 'live' | 'none';

/** The way out, in milliseconds: the iris closes on the sprout, holds a beat, then shuts. */
const EXIT = { close: 800, hold: 58, shut: [860, 1030], end: 1080, plain: 340 };
/** on a phone the film runs on this share of the scroll it takes on a desk */
const PHONE_PACE = 0.68;
const SPROUT = 'M12 2.6v18.8M3.9 7.3l16.2 9.4M3.9 16.7l16.2-9.4';

type Transition = { ready: Promise<void>; finished: Promise<void>; updateCallbackDone: Promise<void> };
type TransitionDocument = Document & { startViewTransition?: (update: () => Promise<void> | void) => Transition };

/** Sign in, or the signed-in learner's first name, in the landing header */
function LandingAccount() {
  const { data, isPending } = useSession();
  if (isPending) return null;
  const first = data?.user.name?.split(' ')[0];
  return (
    <Link className="lp-nav-plans" href="/signin" title={data ? `Signed in as ${data.user.email}` : undefined}>
      {data ? first || 'Account' : 'Sign in'}
    </Link>
  );
}

export default function Landing() {
  const root = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>('wait');
  const [mount, setMount] = useState(false);
  const [did, setDid] = useState({ pet: false, poke: 0, drag: false, sleep: false, asleep: false });
  const modeRef = useRef<Mode>('wait');
  modeRef.current = mode;
  const router = useRouter();
  const [soundOn, setSoundOn] = useState(true);
  /** the browser lets no sound play until the visitor presses or types something */
  const [armed, setArmed] = useState(false);
  useEffect(() => setSoundOn(!isMuted()), []);
  const toggleSound = () => {
    armSound();
    const next = !soundOn;
    setSoundOn(next);
    setMuted(!next);
    if (next) sound('click');
  };
  const leavingRef = useRef(false);
  // past the first screen the header gets a backing, so page text never runs under the logo
  const topRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = topRef.current;
    if (!el) return;
    const set = () => el.toggleAttribute('data-solid', window.scrollY > 40);
    set();
    window.addEventListener('scroll', set, { passive: true });
    return () => window.removeEventListener('scroll', set);
  }, []);

  useEffect(() => {
    router.prefetch(APP);
  }, [router]);

  /**
   * Leaving for the app is the film's last shot, not a cut. The cold open pulled back from the
   * sprout in the dark; the exit is its mirror: Mochi jumps, the lights go down, and an iris of ink
   * closes on the sprout until the screen is ink with one sprout burning in the middle. The app
   * opens from that frame (it is told so through sessionStorage 'mochi-enter').
   */
  const leave = useCallback(
    (e: MouseEvent<HTMLAnchorElement>) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const el = root.current;
      if (!el || leavingRef.current) return;
      leavingRef.current = true;
      const iris = el.querySelector<HTMLElement>('.lp-iris')!;
      const sprout = el.querySelector<HTMLElement>('.lp-sprout')!;
      const film3d = modeRef.current === 'live' && !lp.reduced;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const t0 = performance.now();
      el.classList.add('lp-leaving');
      if (film3d) lp.exit = t0;
      armSound();
      sound('whoosh', 0.6, 0.72);
      let rang = false;

      const go = () => {
        try {
          sessionStorage.setItem('mochi-enter', '1');
        } catch {
          /* private mode: the app simply opens without its entrance */
        }
        const doc = document as TransitionDocument;
        if (!doc.startViewTransition || lp.reduced) {
          router.push(APP);
          return;
        }
        // the old page is held as a picture until the app has replaced it
        const t = doc.startViewTransition(
          () =>
            new Promise<void>((resolve) => {
              router.push(APP);
              const began = performance.now();
              const check = () => {
                if (!document.querySelector('.lp') || performance.now() - began > 3200) resolve();
                else window.setTimeout(check, 30);
              };
              window.setTimeout(check, 30);
            }),
        );
        t.ready.catch(() => {});
        t.updateCallbackDone.catch(() => {});
        t.finished.catch(() => {});
      };

      if (!film3d) {
        // no scene, or reduced motion: ink fades up, the sprout is there, then the app
        iris.style.background = '#0b0b0c';
        iris.style.transition = sprout.style.transition = `opacity ${EXIT.plain - 60}ms ease`;
        requestAnimationFrame(() => {
          iris.style.opacity = '1';
          sprout.style.opacity = '1';
        });
        window.setTimeout(go, EXIT.plain);
        return;
      }

      iris.style.opacity = '1';
      const far = Math.hypot(vw, vh);
      const frame = (now: number) => {
        const t = now - t0;
        const x = lp.starX;
        const y = lp.starY;
        const u = clamp(t / EXIT.close);
        const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        const shut = smooth(span(t, EXIT.shut[0], EXIT.shut[1]));
        const r = lerp(far, EXIT.hold, ease) * (1 - shut);
        const rim = 5 + r * 0.045;
        // an ember edge on the ink, so the closing circle reads as the sprout's own light
        iris.style.background = `radial-gradient(circle at ${x.toFixed(1)}px ${y.toFixed(1)}px, rgba(11,11,12,0) 0, rgba(11,11,12,0) ${r.toFixed(1)}px, rgba(255,150,92,${(0.85 * (1 - shut) * ease).toFixed(3)}) ${r.toFixed(1)}px, #2c140c ${(r + rim * 0.4).toFixed(1)}px, #0b0b0c ${(r + rim).toFixed(1)}px)`;
        if (!rang && t > EXIT.close - 120) {
          rang = true;
          sound('hint', 0.5);
        }
        sprout.style.opacity = shut.toFixed(3);
        sprout.style.transform = `scale(${(1.5 - 0.5 * shut).toFixed(3)})`;
        if (t < EXIT.end) requestAnimationFrame(frame);
        else {
          iris.style.background = '#0b0b0c';
          sprout.style.opacity = '1';
          sprout.style.transform = '';
          go();
        }
      };
      requestAnimationFrame(frame);
    },
    [router],
  );

  // the scene is only fetched where it can run
  useEffect(() => {
    let ok = false;
    try {
      const c = document.createElement('canvas');
      ok = !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch {
      ok = false;
    }
    if (ok) setMount(true);
    else setMode('none');
    const lost = () => setMode('none');
    window.addEventListener('webglcontextlost', lost, true);
    return () => window.removeEventListener('webglcontextlost', lost, true);
  }, []);

  useEffect(() => {
    const sync = () => setDid({ ...lp.did, asleep: lp.asleep });
    lp.listeners.add(sync);
    return () => void lp.listeners.delete(sync);
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const q = <T extends HTMLElement>(sel: string) => el.querySelector<T>(sel)!;
    const all = <T extends HTMLElement>(sel: string) => Array.from(el.querySelectorAll<T>(sel));
    const back = q('.lp-back');
    const front = q('.lp-front');
    const word = q('.lp-word');
    const oEl = q('.lp-o');
    const base = q('.lp-base');
    const zzz = q('.lp-zzz');
    const covers = all('[data-cover]');
    const caps = all('[data-cap]').map((node) => ({ node, a: Number(node.dataset.from), b: Number(node.dataset.to), v: -1 }));
    const sections = ['rail', 'lessons', 'also', 'maker', 'end'].map((id) => q(`#lp-${id}`));
    const rows = all('.lp-lesson');
    const pen = document.createElement('canvas').getContext('2d');
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');

    let vw = 1;
    let vh = 1;
    let pace = 1;
    let tops: number[] = [];
    let rowY: number[] = [];
    let wordX = 0;
    let wordY = 0;
    let lastInput = performance.now();
    let dozed = false; // fell asleep on its own
    let tuckedAt = -1;

    const measure = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      lp.layout = vw < 820 || vw / vh < 0.92 ? 'phone' : 'desk';
      el.dataset.layout = lp.layout;
      // a phone plays the film on a shorter scroll: less thumb work between the moments
      pace = lp.layout === 'phone' ? PHONE_PACE : 1;
      const filmEl = el.querySelector<HTMLElement>('.lp-film');
      if (filmEl) filmEl.style.height = `calc(${FILM_LEN + 1} * ${pace * 100}svh)`;
      const y = window.scrollY;
      tops = sections.map((node) => node.getBoundingClientRect().top + y);
      rowY = rows.map((node) => node.getBoundingClientRect().top + y + node.offsetHeight / 2);
      // the cover: where is the "o" Mochi sits on?
      const held = word.style.transform;
      word.style.transform = 'none';
      const box = word.getBoundingClientRect();
      const o = oEl.getBoundingClientRect();
      const line = base.getBoundingClientRect().top;
      word.style.transform = held;
      wordX = box.left;
      wordY = box.top;
      if (pen) {
        const cs = getComputedStyle(word);
        pen.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const m = pen.measureText('o');
        const ink = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
        const perUnit = (ink * (lp.layout === 'phone' ? 1.16 : 0.9)) / 1.2;
        setCover((o.left + m.width / 2) / vw, (line - m.actualBoundingBoxAscent + perUnit * 0.035) / vh, (1.5 * perUnit) / vh);
      }
      // where the closing words will be once the page is scrolled to the bottom: Mochi stands just above them
      const closing = el.querySelector<HTMLElement>('.lp-end h2');
      if (closing) {
        const fromTop = closing.getBoundingClientRect().top + y - (document.documentElement.scrollHeight - vh);
        setEnd(clamp((fromTop - 26) / vh, 0.3, 0.85));
      }
    };

    const reduce = () => {
      lp.reduced = mq.matches;
      el.dataset.motion = mq.matches ? 'reduced' : 'full';
    };
    reduce();
    measure();

    const input = () => {
      lastInput = performance.now();
      if (dozed) {
        dozed = false;
        lp.asleep = false;
        lp.listeners.forEach((fn) => fn());
      }
    };
    // browsers allow no sound before a gesture: the first press or key opens the audio
    const arm = () => {
      armSound();
      setArmed(true);
      // a small chime, so it's clear the sound is now really on
      if (!isMuted()) window.setTimeout(() => sound('hint', 0.4), 60);
      window.removeEventListener('pointerdown', arm);
      window.removeEventListener('keydown', arm);
    };
    window.addEventListener('pointerdown', arm);
    window.addEventListener('keydown', arm);
    const onMove = (e: PointerEvent) => {
      lp.px = (e.clientX / vw) * 2 - 1;
      lp.py = -((e.clientY / vh) * 2 - 1);
      if (e.pointerType !== 'touch') lp.moved = performance.now();
      input();
    };
    const tuck = () => {
      tuckedAt = lp.asleep ? window.scrollY : -1;
      dozed = false;
    };
    lp.listeners.add(tuck);

    let raf = 0;
    let prev = performance.now();
    let first = true;
    let hot = -1;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const y = window.scrollY;

      // ---- where the page is
      let raw = clamp(y / (vh * pace), 0, FILM_LEN);
      let past = 0;
      const mid = y + vh * 0.5;
      const edge = vh * 0.3;
      for (const top of tops) past += smooth(clamp((mid - (top - edge)) / (2 * edge)));
      if (lp.reduced) {
        raw = still(raw);
        past = Math.round(past);
      }
      const k = first || lp.reduced ? 1 : 1 - Math.exp(-dt * 7);
      lp.s += (raw - lp.s) * k;
      lp.after += (past - lp.after) * k;
      if (Math.abs(raw - lp.s) < 0.0004) lp.s = raw;
      if (Math.abs(past - lp.after) < 0.0004) lp.after = past;
      first = false;
      const s = lp.s;
      const live = modeRef.current === 'live';

      // ---- the cover comes up with the lights, or at once where there is no stage
      const want = modeRef.current === 'none' || lp.reduced || (live && lp.intro > 0.74) || y > 40;
      // set every frame: React rewrites the class list when the stage comes up
      el.classList.toggle('lp-lit', want);
      el.classList.toggle('lp-scrolled', s > 0.3);

      // ---- the film is fixed while it plays, then leaves with the page
      const gone = Math.max(0, y - FILM_LEN * vh * pace);
      const hide = gone > vh * 1.05;
      front.style.transform = back.style.transform = gone > 0 ? `translate3d(0,${-gone}px,0)` : '';
      front.style.visibility = back.style.visibility = hide ? 'hidden' : '';

      if (!hide) {
        const cover = 1 - smooth(span(s, 0.05, 0.48));
        for (const node of covers) {
          node.style.opacity = cover.toFixed(3);
          node.style.visibility = cover < 0.01 ? 'hidden' : '';
        }
        word.style.transform = `translate3d(0,${(-s * vh * 0.1).toFixed(1)}px,0) scale(${(1 + s * 0.05).toFixed(4)})`;
        if (live) {
          // its own sprout lights its name
          const reach = smooth(span(lp.intro, 0.62, 0.96));
          word.style.setProperty('--lx', `${(lp.starX - wordX).toFixed(1)}px`);
          word.style.setProperty('--ly', `${(lp.starY - wordY + s * vh * 0.1).toFixed(1)}px`);
          word.style.setProperty('--lr', `${(Math.max(vw, vh * 1.2) * (0.13 + 0.5 * Math.min(1.25, lp.glow)) * reach).toFixed(1)}px`);
          word.style.setProperty('--lo', reach.toFixed(3));
        }
        for (const c of caps) {
          // with reduced motion the film rests on stills, and each still has its caption whole
          const v = lp.reduced ? (s >= c.a && s <= c.b ? 1 : 0) : smooth(span(s, c.a, c.a + 0.15)) * (1 - smooth(span(s, c.b - 0.15, c.b)));
          if (Math.abs(v - c.v) < 0.002) continue;
          c.v = v;
          const st = c.node.style;
          st.opacity = v.toFixed(3);
          st.visibility = v < 0.01 ? 'hidden' : 'visible';
          if (!lp.reduced) {
            st.filter = v > 0.995 ? '' : `blur(${((1 - v) * 9).toFixed(2)}px)`;
            st.transform = `translate3d(0,${((1 - v) * (s < (c.a + c.b) / 2 ? 18 : -18)).toFixed(1)}px,0)`;
          }
        }
      }

      // ---- the lessons are read by Mochi's light: the row beside it is the bright one
      const lessonsTop = tops[1] - y;
      const lessonsEnd = tops[2] - y;
      if (lessonsTop < vh && lessonsEnd > 0) {
        const lamp = live && lp.layout === 'desk' ? lp.starY + vh * 0.12 : vh * 0.46;
        let best = 0;
        let bestD = 1e9;
        rows.forEach((row, i) => {
          const d = (rowY[i] - y - lamp) / (vh * 0.2);
          if (Math.abs(d) < bestD) {
            bestD = Math.abs(d);
            best = i;
          }
          row.style.setProperty('--near', Math.exp(-d * d).toFixed(3));
        });
        if (best !== hot) {
          hot = best;
          lp.level = best + 1;
        }
      } else {
        hot = -1;
        const level = lessonsEnd <= 0 ? 10 : 3;
        if (lp.level !== level) lp.level = level;
      }

      // ---- left alone for two minutes, it falls asleep; scrolled away from, it wakes
      if (!lp.asleep && live && lp.intro >= 1 && now - lastInput > 120000) {
        lp.asleep = true;
        dozed = true;
        deed('sleep');
      }
      if (lp.asleep && tuckedAt >= 0 && Math.abs(y - tuckedAt) > vh * 0.7) {
        lp.asleep = false;
        tuckedAt = -1;
        lp.listeners.forEach((fn) => fn());
      }
      const snore = live && lp.snoring;
      zzz.style.display = snore ? 'block' : 'none';
      if (snore) zzz.style.transform = `translate3d(${(lp.starX + 10).toFixed(1)}px,${(lp.starY - 26).toFixed(1)}px,0)`;
    };
    raf = requestAnimationFrame(tick);

    let settle = 0;
    const onResize = () => {
      measure();
      window.clearTimeout(settle);
      settle = window.setTimeout(measure, 160);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', input, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('keydown', input);
    mq.addEventListener('change', reduce);
    document.fonts?.ready.then(measure);
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => measure());
    watch?.observe(el);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(settle);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', input);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('keydown', input);
      window.removeEventListener('pointerdown', arm);
      window.removeEventListener('keydown', arm);
      mq.removeEventListener('change', reduce);
      watch?.disconnect();
      lp.listeners.delete(tuck);
      resetStore();
    };
  }, []);

  const tuckIn = () => {
    lp.asleep = !lp.asleep;
    deed('sleep');
  };

  return (
    <div ref={root} className={`lp lp--${mode}`} data-layout="desk">
      <a className="lp-skip" href="#lp-rail">
        Skip the film
      </a>

      {/* ---- behind the canvas */}
      <div className="lp-back">
        <h1 className="lp-word" data-cover aria-label="Mochi">
          <span aria-hidden="true" className="lp-word-a">
            M<span className="lp-o">o</span>
            <i className="lp-base" />
          </span>
          <span aria-hidden="true" className="lp-word-b">
            chi
          </span>
        </h1>
      </div>

      {/* ---- the take */}
      <div className="lp-stage">
        {mount && mode !== 'none' ? (
          <Guard onError={() => setMode('none')}>
            <Stage onReady={() => setMode('live')} />
          </Guard>
        ) : null}
        <div className="lp-iris" />
        <div className="lp-sprout">
          <svg viewBox="0 0 24 24">
            <path d={SPROUT} />
          </svg>
        </div>
      </div>
      <div className="lp-zzz" aria-hidden="true">
        <span>z</span>
        <span>z</span>
        <span>Z</span>
      </div>
      <div className="lp-grain" aria-hidden="true" />

      <header className="lp-top" ref={topRef}>
        <Link href="/" className="lp-mark" aria-label="Mochi, home">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={SPROUT} />
          </svg>
          <span>Mochi</span>
        </Link>
        <nav className="lp-nav" aria-label="Site">
          <button type="button" className="lp-sound" data-waiting={soundOn && !armed} onClick={() => (armed ? toggleSound() : undefined)} aria-pressed={soundOn} aria-label={!soundOn ? 'Sound off' : armed ? 'Sound on' : 'Tap to hear the sound'} title={!soundOn ? 'Sound off' : armed ? 'Sound on' : 'Your browser waits for a tap before it plays sound'}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M2.5 6v4h2.6L8.5 12.5v-9L5.1 6H2.5Z" />
              {soundOn ? <path d="M10.8 6.2a2.6 2.6 0 0 1 0 3.6M12.6 4.4a5.2 5.2 0 0 1 0 7.2" /> : <path d="M11 6.2l3 3.6M14 6.2l-3 3.6" />}
            </svg>
            <span>{!soundOn ? 'Sound off' : armed ? 'Sound on' : 'Tap for sound'}</span>
          </button>
          <Link className="lp-nav-plans lp-nav-wide" href="/plans">
            Plans
          </Link>
          <LandingAccount />
          <a className="lp-nav-src" href={SOURCE} target="_blank" rel="noopener noreferrer">
            Source
          </a>
          <Link href={APP} className="lp-nav-go" onClick={leave}>
            Start practicing
          </Link>
        </nav>
      </header>

      {/* ---- in front of the canvas, for as long as the film plays */}
      <div className="lp-front">
        <div className="lp-cover" data-cover>
          <p className="lp-tag lp-in" style={{ ['--i' as string]: 0 }}>
            A small teacher that sits on your code.
          </p>
          <p className="lp-lede lp-in" style={{ ['--i' as string]: 1 }}>
            Mochi gets you ready for coding assessments. It reads the problem with you, watches the line you are on, and helps one step at a time.
          </p>
          <div className="lp-acts lp-in" style={{ ['--i' as string]: 2 }}>
            <Link href={APP} className="lp-btn" onClick={leave}>
              Start practicing
            </Link>
            <a href={SOURCE} target="_blank" rel="noopener noreferrer" className="lp-link">
              Read the source
            </a>
          </div>
          <p className="lp-note lp-in" style={{ ['--i' as string]: 3 }}>
            Free and open source.
          </p>
          <p className="lp-cue lp-in" style={{ ['--i' as string]: 5 }} aria-hidden="true">
            <i />
          </p>
        </div>

        {CAPTIONS.map((c) => (
          <section key={c.title} className="lp-cap" data-cap data-from={c.from} data-to={c.to}>
            <h2>{c.title}</h2>
            <p>{c.body}</p>
          </section>
        ))}

        <section className="lp-cap lp-quirks" data-cap data-from={QUIRKS_FROM} data-to={99}>
          <h2>Practice is less lonely with something to poke.</h2>
          <ul>
            <li data-done={did.pet}>
              <b>Pet it.</b>
              <span>Stroke its head. It closes its eyes and leans into your hand.</span>
            </li>
            <li data-done={did.poke >= 3}>
              <b>Poke it three times.</b>
              <span>It gets dizzy, then a little offended.{did.poke > 0 && did.poke < 3 ? ` That is ${did.poke}.` : ''}</span>
            </li>
            <li data-done={did.drag}>
              <b>Drag it.</b>
              <span>It wobbles like jelly and keeps watching your code.</span>
            </li>
            <li data-done={did.sleep}>
              <b>Leave it alone for two minutes.</b>
              <span>It falls asleep. It snores. </span>
              <button type="button" className="lp-tuck" onClick={tuckIn} aria-pressed={did.asleep} disabled={mode !== 'live'}>
                {did.asleep ? 'Wake it up' : 'Or tuck it in now'}
              </button>
            </li>
          </ul>
        </section>
      </div>

      <main className="lp-main">
        {/* the film: nothing but room to scroll through */}
        <div className="lp-film" style={{ height: `calc(${FILM_LEN + 1} * 100svh)` }} />

        <section id="lp-rail" className="lp-rail">
          <LogoRail />
        </section>

        <section id="lp-lessons" className="lp-lessons">
          <div className="lp-lessons-head">
            <h2>Ten lessons, in the order that makes them click.</h2>
            <p>Each one is a pattern these tests lean on, and each moves through five stages: the problem, a quiz on the approach, hints, your own code, and explaining it out loud.</p>
            <p className="lp-lessons-lvl">Finish lessons and the sprout grows: petals first, then an ember in orbit, then a ring of sparks.</p>
          </div>
          <ol className="lp-lesson-list">
            {LESSONS.map(([title, pattern], i) => (
              <li key={title} className="lp-lesson">
                <span className="lp-lesson-n">{String(i + 1).padStart(2, '0')}</span>
                <span className="lp-lesson-t">{title}</span>
                <span className="lp-lesson-p">{pattern}</span>
              </li>
            ))}
          </ol>
        </section>

        <section id="lp-also" className="lp-also">
          <h2>Also in the box</h2>
          <dl>
            {ALSO.map(([name, line]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{line}</dd>
              </div>
            ))}
          </dl>
          <p className="lp-also-note">Every problem is original and built on the patterns. Nobody can promise the exact questions, and nothing here pretends to.</p>
        </section>

        <div className="lp-night">
          <div className="lp-maker-sky" aria-hidden="true" />
          <Maker live={mode === 'live'} />

          <section id="lp-end" className="lp-end">
          <h2>
            Open the editor.
            <br />
            Mochi is already on line one.
          </h2>
          <div className="lp-acts">
            <Link href={APP} className="lp-btn" onClick={leave}>
              Start practicing
            </Link>
            <a href={SOURCE} target="_blank" rel="noopener noreferrer" className="lp-link">
              Read the source
            </a>
          </div>
          <footer className="lp-foot">
            <p>Mochi is an original character. It is not affiliated with Amazon, or with any other company shown or named here.</p>
            <p>Free and open source under the MIT licence.</p>
            <nav className="lp-foot-links" aria-label="Policies">
              <Link href="/plans">Plans</Link>
              <Link href="/terms">Terms of Use</Link>
              <Link href="/privacy">Privacy Policy</Link>
              <Link href="/accessibility">Accessibility Statement</Link>
            </nav>
          </footer>
          </section>
        </div>
      </main>
    </div>
  );
}
