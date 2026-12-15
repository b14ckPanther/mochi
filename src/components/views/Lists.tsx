'use client';
import { DAYS, LC, LPS } from '@/lib/content';
import { setState, useAppState } from '@/lib/store';
import { ask } from '@/lib/teacher';
import { H1, H2, Difficulty } from '../ui';

export function LeetList() {
  const s = useAppState();
  const S = ['To do', 'Tried', 'Solved', 'Redo'];
  return (
    <div className="pb-32">
      <div className="mb-3 text-[12px] uppercase tracking-[0.18em] text-mute">Extra repetitions</div>
      <H1>LeetCode list</H1>
      <p className="max-w-[640px] text-[16px] leading-relaxed text-text/85">Public problems that come up often in Amazon interviews. Do each after the matching lesson. Twenty-five minutes each. Stuck at twenty-five? Read the solution, mark it Redo, and write it again tomorrow without looking.</p>
      <div className="mt-8 divide-y divide-line border-y border-line">
        {LC.map(([t, slug, p, d, day]: [string, string, string, string, number], i: number) => { const v = s.lc[slug] || { s: 'To do', n: '' }; return (
          <div key={slug} className="grid grid-cols-[32px_minmax(0,1fr)_82px_112px] items-start gap-x-4 gap-y-1 py-3 text-[14px]">
            <span className="pt-0.5 font-mono text-faint">{String(i + 1).padStart(2, '0')}</span>
            <div className="min-w-0">
              <a href={`https://leetcode.com/problems/${slug}/`} target="_blank" rel="noopener noreferrer" className="text-[15px] hover:text-accent">{t}</a>
              <div className="mt-0.5 text-[13px] text-mute">{p} · <a href={`https://leetcode.com/problems/${slug}/solutions/`} target="_blank" rel="noopener noreferrer" className="text-accent/80 hover:text-accent">solutions</a> · <span className="font-mono text-[12px]">{DAYS[day]}</span></div>
            </div>
            <span className="pt-0.5"><Difficulty d={d} /></span>
            <select value={v.s} onChange={(e) => setState((x) => { x.lc[slug] = { ...(x.lc[slug] || { n: '' }), s: e.target.value }; })} className={`rounded-lg border border-line bg-raise px-2 py-1 text-[13px] outline-none ${v.s === 'Solved' ? 'text-accent' : 'text-text'}`}>{S.map((o) => <option key={o}>{o}</option>)}</select>
            <div className="col-start-2 col-end-5"><input value={v.n} onChange={(e) => setState((x) => { x.lc[slug] = { ...(x.lc[slug] || { s: 'To do' }), n: e.target.value }; })} placeholder="what tripped me up" className="w-full rounded-lg border border-transparent bg-transparent px-0 py-0.5 text-[13px] outline-none placeholder:text-faint focus:border-line" /></div>
          </div>); })}
      </div>
    </div>
  );
}

const COSTS: [string, string, string][] = [
  ['list.append(x), list.pop()', 'O(1)', ''], ['list.pop(0), list.insert(0, x)', 'O(n)', 'use deque'], ['x in list', 'O(n)', 'use a set'],
  ['x in set, d[key], d.get()', 'O(1) average', ''], ['a[i:j]', 'O(j − i)', 'copies, slow inside loops'], ['sum, min, max, a.count(x)', 'O(n)', 'slow inside loops'],
  ['sorted(a), a.sort()', 'O(n log n)', ''], ['heappush, heappop', 'O(log n)', 'heapify is O(n)'], ['deque.append, popleft', 'O(1)', ''], ['s1 + s2 in a loop', 'O(n) each time', 'collect, then "".join()'],
];
export function Kit() {
  const s = useAppState();
  const practise = (lp: string, q: string) => ask(s.view, `BEHAVIORAL_PRACTICE. Be my Amazon interviewer for the principle "${lp}". Ask me: "${q}" Then wait for my answer.`, `Practise: ${q}`);
  return (
    <div className="pb-32">
      <div className="mb-3 text-[12px] uppercase tracking-[0.18em] text-mute">Everything the interview checks</div>
      <H1>Interview kit</H1>
      <p className="max-w-[680px] text-[17px] leading-relaxed text-text/85">Tests are only part of it. Amazon also looks at how you think: whether you can explain an approach, state its complexity, catch edge cases, and talk about your work in clear stories.</p>

      <H2>Introducing yourself</H2>
      <div className="max-w-[760px] text-[15.5px] leading-relaxed">
        <p className="text-mute">Not part of the online assessment: it's two coding problems, a work simulation and a survey, with no talking. If you pass, the interviews after it usually open with <span className="text-text">"Tell me about yourself"</span>. Prepare it once, now, and it'll be ready.</p>
        <ol className="mt-4 list-decimal space-y-1.5 pl-5"><li><b>Now</b> · who you are as an engineer in one line, and what you build.</li><li><b>Before</b> · one or two things you built that you're proud of, with one concrete result.</li><li><b>Why this</b> · why this role and why Amazon, in your own words.</li></ol>
        <p className="mt-3 text-mute">Sixty to ninety seconds. Practise it out loud with Mochi from the panel.</p>
      </div>

      <H2>How to talk through any problem</H2>
      <ol className="max-w-[760px] list-decimal space-y-2 pl-5 text-[15.5px] leading-relaxed">
        <li><b>Clarify.</b> Restate it in one line. Ask about input size, empty input, negatives, duplicates, ties.</li>
        <li><b>Work a small example by hand,</b> out loud, before any code.</li>
        <li><b>Name the brute force and its cost.</b> It shows you understand the problem.</li>
        <li><b>Find the repeated work.</b> That's where the better pattern comes from.</li>
        <li><b>State the plan and its complexity</b> before you write code.</li>
        <li><b>Code it cleanly.</b> Clear names, no clever one-liners you can't explain.</li>
        <li><b>Test it yourself,</b> with your example, then the edge cases.</li>
        <li><b>Finish with the complexity,</b> time and space, and one sentence of why.</li>
      </ol>

      <H2>What fits in time</H2>
      <div className="grid max-w-[860px] grid-cols-2 gap-10 text-[15px]">
        <div className="divide-y divide-line border-y border-line">{[['10–20', 'O(2ⁿ), backtracking'], ['500', 'O(n³)'], ['5,000', 'O(n²)'], ['10⁵ – 10⁶', 'O(n log n) or O(n)'], ['values to 10⁹', 'O(log n), binary search']].map(([a, b]) => <div key={a} className="flex justify-between py-2.5"><span className="font-mono text-mute">n ≤ {a}</span><span className={a.startsWith('10⁵') ? 'text-accent' : ''}>{b}</span></div>)}</div>
        <ul className="space-y-2 leading-relaxed text-text/85"><li>"Time is O(n) because each element is pushed and popped at most once."</li><li>"Space is O(n) for the dictionary."</li><li>Sorting is O(n log n) time.</li><li>Recursion depth d costs O(d) stack space.</li></ul>
      </div>
      <h3 className="mb-3 mt-10 text-[15px] font-medium">Cost of Python operations</h3>
      <div className="max-w-[860px] divide-y divide-line border-y border-line text-[14.5px]">{COSTS.map(([o, c, w]) => <div key={o} className="grid grid-cols-[1.4fr_.8fr_1fr] py-2.5"><code className="font-mono text-text/90">{o}</code><span className="font-mono text-accent">{c}</span><span className="text-mute">{w}</span></div>)}</div>

      <H2>Edge cases hidden tests try</H2>
      <div className="grid max-w-[760px] grid-cols-2 gap-x-10 gap-y-2 text-[15px] text-text/85">{['One element, or empty if allowed', 'All values the same', 'Already sorted, reverse sorted', 'k = 0, k = 1, k = n', 'Negatives and zeros', 'Ties: is the tie rule applied?', 'Very large values', 'The biggest n: fast enough?'].map((x) => <div key={x} className="border-b border-line py-2">{x}</div>)}</div>

      <H2>Amazon's Leadership Principles</H2>
      <p className="max-w-[700px] text-[15.5px] leading-relaxed text-text/85">The later interviews and the work simulation are built on these. Prepare four or five true stories from your own projects that bend to several principles. Use STAR: Situation, Task, Action (what you did, the longest part), Result. Click a question to practise it with Mochi as your interviewer.</p>
      <div className="mt-6 max-w-[900px] divide-y divide-line border-y border-line">{LPS.map(([n, m, q]: [string, string, string]) => <div key={n} className="grid grid-cols-[230px_1fr] gap-6 py-3 text-[14.5px]"><div><div className="font-medium">{n}</div><div className="mt-0.5 text-[13px] text-mute">{m}</div></div><button onClick={() => practise(n, q)} className="text-left text-text/85 hover:text-accent cursor-pointer">{q}</button></div>)}</div>

      <H2>The other parts of the assessment</H2>
      <div className="grid max-w-[900px] grid-cols-3 gap-8 text-[14.5px] leading-relaxed">
        <div><div className="mb-2 font-medium">Work simulation · ~45 min</div><p className="text-mute">You play an engineer handling emails and decisions. Pick what puts the customer first, takes ownership, and checks the data before deciding. Take reasonable action yourself, then inform.</p></div>
        <div><div className="mb-2 font-medium">Work style survey · ~6 min</div><p className="text-mute">Answer honestly and consistently; similar statements come back reworded. First honest answer, don't overthink.</p></div>
        <div><div className="mb-2 font-medium">Problem 2 · repo with an AI assistant</div><p className="text-mute">Read the code and tests first. Run the tests, understand why they fail. Ask the assistant small things and check every line. Small changes, test after each.</p></div>
      </div>
    </div>
  );
}

export function Sheet() {
  return (
    <div className="pb-32">
      <div className="mb-3 text-[12px] uppercase tracking-[0.18em] text-mute">Read this the morning of the test</div>
      <H1>Cheat sheet</H1>
      <div className="mt-8 grid max-w-[920px] grid-cols-2 gap-12 text-[15px] leading-relaxed">
        <div><h3 className="mb-3 font-medium">Words in the question, and the pattern</h3>
          <div className="divide-y divide-line border-y border-line">{[['longest / shortest contiguous', 'sliding window'], ['subarray sum, negatives allowed', 'prefix sums + dict'], ['pairs that add up to', 'dict of complements'], ['minimum X that still works', 'binary search on the answer'], ['next greater / smaller', 'monotonic stack'], ['top k, k closest', 'heap or sort'], ['intervals, meetings', 'sort by start'], ['grid, fewest steps', 'BFS with deque']].map(([a, b]) => <div key={a} className="flex justify-between gap-4 py-2"><span className="text-mute">{a}</span><span>{b}</span></div>)}</div></div>
        <div><h3 className="mb-3 font-medium">During the test</h3>
          <ul className="space-y-2 text-text/85"><li>Read twice. Underline tie rules and limits.</li><li>Run the samples first, then think of edge cases.</li><li>A slow correct version beats nothing. Submit it, then improve.</li><li>Stay in one window. It's proctored.</li><li>Pick Python 3 before you start. You can't switch later.</li></ul></div>
      </div>
      <h3 className="mb-3 mt-12 font-medium">Python you should type without thinking</h3>
      <pre className="max-w-[920px] whitespace-pre-wrap rounded-2xl border border-line bg-[#0e0e0f] px-6 py-5 font-mono text-[14.5px] leading-[1.7]">{`from collections import Counter, defaultdict, deque
import heapq, bisect

cnt = Counter(items)                    # counting
g = defaultdict(list)                   # grouping
q = deque([start]); q.popleft()         # BFS queue, O(1)
heapq.heappush(h, (dist, node))         # min-heap; push -x for a max-heap
heapq.nsmallest(k, a, key=...)          # top k
sorted(a, key=lambda x: (-x[1], x[0]))  # two sort rules
bisect.bisect_left(sorted_a, x)         # binary search in a sorted list
(a + b - 1) // b                        # ceil(a / b) without floats
float('inf')                            # infinity, for min()`}</pre>
    </div>
  );
}
