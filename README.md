# Mochi

A small 3D teacher for coding assessments. Mochi reads the problem with you, sits on the line you're typing, and pushes you one step further than you'd go alone.

![Mochi typing a solution on the landing page](docs/landing.png)

I built this to practise for an online assessment. Practising alone was boring, so I gave the practice a face, and then made it something other students can use too.

## What it does

- **Ten lessons** on the patterns coding assessments lean on: hashing, two pointers, sliding window, prefix sums, heaps, binary search on the answer, BFS and more.
- **A Python refresh**: ten short drills for anyone who hasn't written loops by hand in a while.
- **Real grading**: visible samples, hidden tests, and one large input that fails slow code. Python runs in your browser with Pyodide.
- **Live sessions**: press *Guide me step by step* and Mochi plans the solution as comments in your editor, gives you one small task at a time, and checks your work. Press *Solve it with me* and it writes the solution into your editor a few lines at a time, runs the tests, then asks you to retype it from memory.
- **Step through your code** line by line and watch every variable change.
- **A 70-minute mock**, pattern cards with spaced repetition, a cheat sheet and an interview kit.
- **Progress** for every lesson and drill, with an overall completion percentage.

![Mochi solving a problem in the editor](docs/solve.png)

## Mochi

Mochi is an original character, built in code with three.js. You can pet it, poke it, drag it around the app, and if you leave it alone for two minutes it falls asleep and snores.

![Mochi asleep on the home page](docs/asleep.png)

## Run it

You need Node 20+, pnpm and a Claude API key.

```bash
pnpm install
cp .env.local.example .env.local   # then paste your key into .env.local
pnpm dev
```

Open http://localhost:4848. The landing page is at `/` and the app is at `/learn`.

The key stays on your machine. The browser talks to two small API routes in this project, and only those routes talk to Claude. Your progress is saved in your browser's local storage.

## A note on honesty

Real assessment questions are confidential and change over time, so no one can promise the exact ones. Every problem here is original and built on the patterns the assessments actually use, graded the same way.

## Stack

Next.js, React, TypeScript, Tailwind, React Three Fiber, Monaco, Pyodide and the Anthropic SDK. Sound effects are synthesised in the browser with Web Audio.

## Credits

Fonts: Ubuntu and Ubuntu Mono (Ubuntu Font Licence) and Cabinet Grotesk (Fontshare).

## Author

Made by Nour Alden Mousa. More of my work at [zangeel.dev](https://zangeel.dev).
[GitHub](https://github.com/b14ckPanther) · [LinkedIn](https://www.linkedin.com/in/nouraldenmousa/)

## Licence

MIT
