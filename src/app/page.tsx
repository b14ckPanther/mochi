import Link from 'next/link';
import LiveDemo from '@/components/landing/LiveDemo';

const PORTFOLIO = 'https://zangeel.dev';
const SOURCE = 'https://github.com/b14ckPanther/oa-tutor';

const SESSION = [
  ['Mochi reads the question with you.', 'It asks what pattern you see before anyone writes a line. Pseudocode, English, Hebrew or Arabic all count.'],
  ['It plans in comments. You write the code.', 'The plan lands in your editor as comments, one small step at a time, each with a time box.'],
  ['Stuck twice? It writes one line and says why.', 'Never the whole thing unless you ask. Ask, and it solves it live in your editor, a few lines at a time.'],
  ['Then the real grading, and a retype.', 'Visible samples, hidden tests, and one huge input that fails slow code. Then you type it again from memory.'],
];

const QUIRKS = [
  ['Pet it.', 'It closes its eyes and leans into your hand.'],
  ['Poke it three times.', 'It gets dizzy, then a little offended.'],
  ['Walk away for two minutes.', 'It falls asleep. It snores.'],
  ['Drag it anywhere.', 'It wobbles like jelly and keeps watching your code.'],
];

const INSIDE = [
  ['Ten lessons', 'One for each pattern coding assessments lean on: hashing, two pointers, sliding window, heaps, BFS and more.'],
  ['A Python refresh', 'Ten short drills for anyone who has not written loops by hand in a while.'],
  ['A timed mock', 'Two problems, 70 minutes, graded like the real thing.'],
  ['An interview kit', 'Complexity cheat sheet, behavioural prompts, and how to talk about yourself.'],
];

export default function Landing() {
  return (
    <div className="landing min-h-screen overflow-x-hidden bg-ink text-[#efe7df]">
      <header className="mx-auto flex max-w-[1240px] items-center justify-between px-6 py-6 md:px-10">
        <Link href="/" className="font-display text-[22px] font-extrabold tracking-tight">Mochi</Link>
        <nav className="flex items-center gap-6 text-[14.5px] text-[#8c857e]">
          <a href={SOURCE} target="_blank" rel="noopener noreferrer" className="transition hover:text-[#efe7df]">Source</a>
          <a href={PORTFOLIO} target="_blank" rel="noopener noreferrer" className="hidden transition hover:text-[#efe7df] sm:inline">Who made this</a>
          <Link href="/learn" className="rounded-full border border-[#2c2a2e] px-4 py-2 text-[#efe7df] transition hover:border-[#d97757]">Open the app</Link>
        </nav>
      </header>

      {/* hero */}
      <section className="mx-auto grid max-w-[1240px] grid-cols-1 items-center gap-14 px-6 pb-28 pt-10 md:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] lg:pt-20">
        <div>
          <h1 className="font-display text-[clamp(44px,7.6vw,112px)] font-extrabold leading-[0.9] tracking-[-0.035em]">
            A teacher that sits on your code.
          </h1>
          <p className="mt-8 max-w-[470px] text-[18px] leading-[1.6] text-[#b4aca4]">
            Mochi is a small 3D tutor for coding assessments. It reads the problem with you, watches you type, and pushes you one line further than you would go alone.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Link href="/learn" className="rounded-full bg-[#d97757] px-6 py-3.5 text-[15.5px] font-medium text-[#1a0f0a] transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d97757]">Start practicing</Link>
            <a href={SOURCE} target="_blank" rel="noopener noreferrer" className="px-2 py-3 text-[15.5px] text-[#b4aca4] underline decoration-[#3a373b] underline-offset-[6px] transition hover:text-[#efe7df] hover:decoration-[#efe7df]">Read the source</a>
          </div>
          <p className="mt-6 text-[13.5px] text-[#6f6a66]">Free and open source. Runs on your machine with your own Claude API key.</p>
        </div>
        <div className="min-w-0 pt-24 lg:pt-16"><LiveDemo /></div>
      </section>

      {/* a session */}
      <section className="border-t border-[#1d1c20]">
        <div className="mx-auto grid max-w-[1240px] gap-14 px-6 py-28 md:px-10 lg:grid-cols-[380px_1fr]">
          <h2 className="font-display text-[44px] font-extrabold leading-[0.98] tracking-[-0.02em] lg:sticky lg:top-24 lg:self-start">How a session with Mochi goes</h2>
          <ol className="space-y-12">
            {SESSION.map(([t, d], i) => (
              <li key={t} className="grid grid-cols-[44px_1fr] gap-4">
                <span className="font-display text-[28px] font-extrabold leading-none text-[#d97757]">{i + 1}</span>
                <div><div className="text-[22px] font-medium leading-snug">{t}</div><p className="mt-2 max-w-[560px] text-[16.5px] leading-[1.65] text-[#9d958d]">{d}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* quirks */}
      <section className="border-t border-[#1d1c20] bg-[#0e0d0f]">
        <div className="mx-auto max-w-[1240px] px-6 py-28 md:px-10">
          <h2 className="max-w-[700px] font-display text-[44px] font-extrabold leading-[0.98] tracking-[-0.02em]">Practice is less lonely with something to poke.</h2>
          <dl className="mt-14 grid gap-x-16 gap-y-10 md:grid-cols-2">
            {QUIRKS.map(([t, d]) => (
              <div key={t}><dt className="font-display text-[30px] font-extrabold tracking-[-0.01em]">{t}</dt><dd className="mt-1 text-[17px] text-[#9d958d]">{d}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      {/* inside */}
      <section className="border-t border-[#1d1c20]">
        <div className="mx-auto grid max-w-[1240px] gap-14 px-6 py-28 md:px-10 lg:grid-cols-[380px_1fr]">
          <div>
            <h2 className="font-display text-[44px] font-extrabold leading-[0.98] tracking-[-0.02em]">What you practice</h2>
            <p className="mt-5 max-w-[340px] text-[16px] leading-[1.65] text-[#9d958d]">Every problem is original and built on the patterns the assessments use. Nobody can promise the exact questions, and nothing here pretends to.</p>
          </div>
          <dl className="grid gap-x-12 gap-y-10 sm:grid-cols-2">
            {INSIDE.map(([t, d]) => (
              <div key={t} className="border-t border-[#26252a] pt-5"><dt className="text-[19px] font-medium">{t}</dt><dd className="mt-2 text-[15.5px] leading-[1.65] text-[#9d958d]">{d}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      {/* maker */}
      <section className="border-t border-[#1d1c20]">
        <div className="mx-auto max-w-[1240px] px-6 py-28 md:px-10">
          <div className="grid items-end gap-10 lg:grid-cols-[1fr_auto]">
            <div>
              <p className="text-[16px] text-[#8c857e]">Made by</p>
              <a href={PORTFOLIO} target="_blank" rel="noopener noreferrer" className="group mt-2 block font-display text-[clamp(44px,6vw,84px)] font-extrabold leading-[0.95] tracking-[-0.03em]">
                Nour Alden Mousa<span className="ml-4 inline-block text-[#d97757] transition-transform group-hover:translate-x-2">↗</span>
              </a>
              <p className="mt-6 max-w-[560px] text-[17px] leading-[1.65] text-[#b4aca4]">I'm a software developer who builds web apps. I made Mochi to practise for an assessment, then cleaned it up so anyone can use it. More of my work is on my portfolio.</p>
            </div>
            <nav className="flex flex-wrap gap-x-7 gap-y-3 text-[15.5px]">
              <a href={PORTFOLIO} target="_blank" rel="noopener noreferrer" className="text-[#efe7df] underline decoration-[#d97757] underline-offset-[6px]">Portfolio</a>
              <a href="https://github.com/b14ckPanther" target="_blank" rel="noopener noreferrer" className="text-[#b4aca4] transition hover:text-[#efe7df]">GitHub</a>
              <a href="https://www.linkedin.com/in/nouraldenmousa/" target="_blank" rel="noopener noreferrer" className="text-[#b4aca4] transition hover:text-[#efe7df]">LinkedIn</a>
              <a href="mailto:nouraldenmousa.is@gmail.com" className="text-[#b4aca4] transition hover:text-[#efe7df]">Email</a>
            </nav>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#1d1c20]">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-6 py-8 text-[13.5px] text-[#6f6a66] md:px-10">
          <span>Mochi is an original character. Not affiliated with Amazon or any other company.</span>
          <Link href="/learn" className="text-[#b4aca4] transition hover:text-[#efe7df]">Open the app</Link>
        </div>
      </footer>
    </div>
  );
}
