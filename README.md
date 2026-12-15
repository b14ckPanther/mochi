<div align="center">

<img src="docs/landing.png" alt="Mochi standing on a line of Python it is writing" width="100%" />

# Mochi

**A small 3D teacher that sits on your code.**

Mochi helps you get ready for coding online assessments. It reads the problem with you, watches you type, and either guides you one step at a time or solves the problem live in your editor while explaining every line.

[Run it locally](#run-it-locally) · [What's inside](#whats-inside) · [Engineering notes](#engineering-notes) · [Made by](#made-by)

[![CI](https://github.com/b14ckPanther/mochi/actions/workflows/ci.yml/badge.svg)](https://github.com/b14ckPanther/mochi/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-0b0b0c?style=flat-square)
![three.js](https://img.shields.io/badge/three.js-r187-0b0b0c?style=flat-square)
![Claude](https://img.shields.io/badge/Claude-API-d97757?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-0b0b0c?style=flat-square)
![Licence](https://img.shields.io/badge/licence-MIT-0b0b0c?style=flat-square)

</div>

---

## Why Mochi exists

Online assessments are timed, silent and graded by hidden tests. Most practice tools give you a problem and a red or green result, and nothing in between. Practising like that is lonely and easy to quit.

Mochi sits in the space between. It asks what pattern you see before you write anything, accepts pseudocode in any language, nudges you when you stall, and if you ask, writes the solution in front of you, a few lines at a time, then asks you to type it again from memory.

## A session with Mochi

Open any lesson or drill and press one of two buttons.

**Guide me step by step**

1. Mochi reads the question and asks how you would approach it.
2. It writes the plan into your editor as comments.
3. You get one small task at a time, with a time box. Press *Done, check it*, *I'm stuck* or *Show me this step*.
4. Stuck twice on the same step? It writes that one line and explains why.

**Solve it with me**

1. Mochi explains how to recognise this kind of problem.
2. It types the solution into your editor, 2 to 5 lines at a time, each with a comment.
3. It runs the full tests, fixes anything that fails, and states the time and space complexity.
4. Then it hands the keyboard back: retype it from memory.

While you work, Mochi watches. It speaks up when you run tests, when you pause after editing, or when you have been quiet on a step for a while. You can talk to it at any time.

<img src="docs/solve.png" alt="Mochi sitting on the code it is writing, with its explanation in the side panel" width="100%" />

## What's inside

### Ten lessons, one pattern each

| # | Problem | Pattern |
|---|---|---|
| 1 | Trending products | Counting with a dictionary |
| 2 | Matching shipments | Dictionary of complements |
| 3 | Delivery windows | Sort, then sweep |
| 4 | Load the truck | Greedy after sorting |
| 5 | Balanced servers | Sort and a fixed window |
| 6 | Warehouse restock | Sliding window |
| 7 | Inventory balance | Prefix sums and a dictionary |
| 8 | Price drop alert | Monotonic stack |
| 9 | Server speed | Binary search on the answer |
| 10 | Farthest customer | Multi-source BFS on a grid |

Every lesson moves through five stages: the problem, a quiz on the approach, hints, your own code, and explaining it the way you would in an interview.

### Also

- **Python refresh.** Ten short drills for anyone who hasn't written loops by hand in a while.
- **Real grading.** Visible samples, hidden tests generated from a reference solution, and one large input that fails slow code, with a time limit per test.
- **Step through your code.** Run your own code line by line and watch every variable change.
- **Select to explain.** Highlight any part of your code and Mochi explains what it does.
- **Mock assessment.** Two problems, 70 minutes.
- **Pattern cards** with spaced repetition, a complexity cheat sheet, and an interview kit with behavioural prompts.
- **A LeetCode list** with links to each problem's solutions.
- **Progress.** A completion percentage, per-lesson progress, XP, levels and achievements.

## Meet Mochi

Mochi is an original character, built entirely in code with three.js. It has ten moods and reacts to what happens: it thinks while you think, celebrates when the tests pass, and gets nervous when you skip the warm-up.

- **Pet it** and it closes its eyes, leans into your hand, and sends up hearts.
- **Poke it** three times and it gets dizzy, then a little offended.
- **Drag it** anywhere in the app. It wobbles like jelly and keeps watching your code.
- **Leave it alone for two minutes** and it falls asleep and snores.
- **Level up** and its sprout grows petals, then an orbiting ember, then a ring of sparks.

<img src="docs/asleep.png" alt="Mochi asleep on the home page, with Zs floating up" width="100%" />

## Run it locally

You need Node 20 or newer, pnpm, and a Claude API key from the [Claude Console](https://console.anthropic.com/).

```bash
git clone https://github.com/b14ckPanther/mochi.git
cd mochi
pnpm install
cp .env.local.example .env.local   # paste your key into .env.local
pnpm dev
```

Open [localhost:4848](http://localhost:4848). The landing page is at `/` and the app is at `/learn`.

You can pick the model in the teacher panel: Opus for the best teaching, Sonnet for a balance, Haiku for speed and cost.

## How it works

```
browser                                          your machine
┌──────────────────────────────────────────┐     ┌────────────────────────┐
│ Monaco editor  ◄── Mochi types here      │     │ /api/tutor  (stream)   │──► Claude
│ Pyodide worker  ── runs and grades code  │ ──► │ /api/agent  (tools)    │──► Claude
│ Agent loop      ── runs Mochi's tools    │     └────────────────────────┘
│ three.js scene  ── Mochi                 │
└──────────────────────────────────────────┘
```

- **Your code never leaves the browser to run.** Python runs in a Web Worker with Pyodide. Grading kills the worker if a test takes too long.
- **Mochi acts through tools.** The agent route gives Claude a small set of tools: `say`, `point`, `write`, `replace_lines`, `delete_lines`, `run_tests`, `your_turn` and `stay_quiet`. The browser runs each tool on your editor and sends the result back, so you see every keystroke Mochi makes.
- **The key stays on your machine.** Only the two server routes in this project read it. The browser never sees it.
- **Progress is stored in your browser** with local storage. There is no account and no database.
- **Sound effects are synthesised** with the Web Audio API. There are no audio files.

### Project layout

```
src/
  app/
    page.tsx              landing page
    learn/page.tsx        the app
    api/tutor, api/agent  the only code that talks to Claude
  components/
    teacher/              Mochi: geometry, moods, particles, scene
    TeacherPanel.tsx      chat and live sessions
    Roamer.tsx            Mochi flying around the app
    CodeEditor.tsx        Monaco plus Mochi's typing
    Workbench.tsx         run, submit, step through
    views/                lessons, drills, mock, cards, progress
  lib/
    agent.ts              the live session loop and tools
    python.ts             grading through the Pyodide worker
    content.ts            lessons, drills and lists
    __tests__/            unit tests
public/py-worker.js       the Python runner
scripts/                  reference solution checker
```

## Engineering notes

The parts that took the most thought.

**The agent loop runs in the browser, not on the server.** Claude answers with tool calls. The browser runs each one against the editor and sends the result back, up to 14 steps per turn. The server route stays stateless and is the only place that reads the API key. Mochi's edits go through Monaco's edit stack, so you can undo them with Cmd+Z like your own typing. Thinking blocks are kept between turns, and long sessions restart from the current code instead of growing forever.

**Grading can't freeze the tab.** Python runs in a Web Worker. Each test has a 2-second limit, and the whole run has a hard timeout that kills and restarts the worker, so `while True:` in your code costs you a test, not the page. Hidden tests come from a seeded generator, and the expected answers come from a reference solution.

**The reference solutions are checked.** If a reference is wrong, correct code gets marked wrong, which is the worst bug a practice tool can have. `scripts/check_solutions.py` runs the trickiest ones against slow brute-force versions on 3,000 random inputs, in CI.

**Mochi has no model files.** The body, eyes, sprout and particles are built from code. Each mood is a pose: a set of numbers for eye shape, lean, arm angles, glow and more. Moods blend through springs, which is why Mochi overshoots a little when it jumps. Petting, poking and dragging are separate touch zones on the body.

**Nothing is downloaded for sound.** About twenty effects, from the purr to the snore, are synthesised with Web Audio and pre-rendered once with an `OfflineAudioContext`, so playing one costs nothing.

**The system prompt is cached.** The teaching rules are long and identical on every call, so they are sent with prompt caching, which keeps live sessions fast and cheap.

### Checks

```bash
pnpm typecheck                      # TypeScript, strict
pnpm test                           # grading, progress and spaced repetition
python3 scripts/check_solutions.py  # reference solutions against brute force
```

All three run in CI on every push, with a production build.

## Roadmap

- A hosted demo that doesn't need your own key
- More languages for the code editor (Java and C++)
- More lessons: graphs, dynamic programming and intervals
- Recorded sessions you can replay

## A note on honesty

Real assessment questions are confidential and change over time, so nobody can promise you the exact ones. Every problem in Mochi is original. Each is built on a pattern these assessments actually use, and graded the same way. Mochi is not affiliated with Amazon or any other company.

## Contributing

Issues and pull requests are welcome, especially new lessons, better hints and accessibility fixes. Please keep problems original.

## Credits

- Fonts: [Ubuntu and Ubuntu Mono](https://design.ubuntu.com/font) (Ubuntu Font Licence) and [Cabinet Grotesk](https://www.fontshare.com/fonts/cabinet-grotesk) (Fontshare).
- Python in the browser by [Pyodide](https://pyodide.org). Editor by [Monaco](https://microsoft.github.io/monaco-editor/).

## Made by

**Nour Alden Mousa**, a software developer who builds web apps.
See more of my work at [zangeel.dev](https://zangeel.dev) · [GitHub](https://github.com/b14ckPanther) · [LinkedIn](https://www.linkedin.com/in/nouraldenmousa/)

## Licence

[MIT](LICENSE)
