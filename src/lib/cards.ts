/* Pattern cards: one per lesson. Data only. Cards are listed in lesson order. */

export type PatternCard = {
  id: string;
  lessonId: string;
  name: string;
  hook: string;
  trigger: string[];
  skeleton: string;
  complexity: string;
  trap: string;
  mnemonic: string;
  glyph: string;
};

export const CARDS: PatternCard[] = [
  {
    id: 'tally',
    lessonId: 'top_products',
    name: 'The Tally',
    hook: 'A clipboard guy making tally marks at the door, one stroke per visitor.',
    trigger: ['how many times does each appear', 'most frequent / top k', 'find duplicates', 'group by value'],
    skeleton: `from collections import Counter

def top_k(items, k):
    count = Counter(items)
    # sort by count desc, then name asc for ties
    ranked = sorted(count, key=lambda x: (-count[x], x))
    return ranked[:k]`,
    complexity: 'O(n) to count, O(u log u) to rank u unique items',
    trap: 'Forgetting a tie-break rule. Equal counts must still come out in a defined order.',
    mnemonic: 'If you are counting by eye, you are doing it wrong. Hire a dictionary.',
    glyph: `a | ||||
b | ||
c | |
  \\_ key -> count`,
  },
  {
    id: 'matchmaker',
    lessonId: 'count_shipment_pairs',
    name: 'The Matchmaker',
    hook: 'Everyone arrives alone, checks the guest book for their perfect match, then signs in.',
    trigger: ['count pairs that sum to', 'two values that add up to', 'divisible by m', 'how many pairs (i, j)'],
    skeleton: `from collections import Counter

def count_pairs(nums, m):
    seen = Counter()
    total = 0
    for x in nums:
        r = x % m
        total += seen[(m - r) % m]   # match first
        seen[r] += 1                 # then sign in
    return total`,
    complexity: 'O(n) time, O(m) space',
    trap: 'Adding x to the book before looking up its match, so it pairs with itself.',
    mnemonic: 'Look for your date first. Sign the guest book second.',
    glyph: `  x --> need = m - x
  [ seen ]  <- ask
     ^
  then add x`,
  },
  {
    id: 'zipper',
    lessonId: 'merge_delivery_windows',
    name: 'The Zipper',
    hook: 'Line everything up by start time, then zip: overlap and the teeth merge, gap and a new row begins.',
    trigger: ['merge overlapping intervals', 'ranges / windows / meetings', 'minimum rooms or merges', 'do any two overlap'],
    skeleton: `def merge(windows):
    windows.sort()
    out = []
    for s, e in windows:
        if out and s <= out[-1][1]:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out`,
    complexity: 'O(n log n) for the sort, O(n) sweep',
    trap: 'Setting the end to e instead of max(end, e), which shrinks a window that fully contains the next one.',
    mnemonic: 'Sort first, argue later.',
    glyph: `[--a--]
    [--b--]    -> [------]
          [-c-]   [-c-]`,
  },
  {
    id: 'hungry',
    lessonId: 'max_units',
    name: 'The Hungry Hippo',
    hook: 'Always grab the juiciest thing first and stop when the mouth is full.',
    trigger: ['maximize total value', 'limited capacity / budget', 'pick the best first', 'at most k items'],
    skeleton: `def max_units(boxes, capacity):
    # boxes: [(count, units_per_box), ...]
    total = 0
    for count, units in sorted(boxes, key=lambda b: -b[1]):
        take = min(count, capacity)
        total += take * units
        capacity -= take
        if capacity == 0:
            break
    return total`,
    complexity: 'O(n log n) for the sort',
    trap: 'Sorting by the wrong key (box count instead of value per box), or forgetting that the last item may be only partly taken.',
    mnemonic: 'Greedy is only smart when you sort by the right thing.',
    glyph: `9 8 5 2 1   <- sorted
[9][8][5]...|     <- full
 ^ ^ ^  stop`,
  },
  {
    id: 'picture-frame',
    lessonId: 'min_spread',
    name: 'The Picture Frame',
    hook: 'Sorted values sit on a shelf. Slide a frame of exactly k across and keep the tightest shot.',
    trigger: ['smallest difference among k items', 'choose k so max - min is least', 'closest group of k', 'minimize the spread'],
    skeleton: `def min_spread(loads, k):
    a = sorted(loads)
    return min(a[i + k - 1] - a[i]
               for i in range(len(a) - k + 1))`,
    complexity: 'O(n log n) time',
    trap: 'Off-by-one: the last frame starts at len(a) - k, so range goes to len(a) - k + 1.',
    mnemonic: 'After sorting, the best group is always a neighbourhood.',
    glyph: `1  4  5  7  9  14
   [4  5  7]       <- k = 3
      [5  7  9]`,
  },
  {
    id: 'caterpillar',
    lessonId: 'longest_restock',
    name: 'The Caterpillar',
    hook: 'The head munches forward; whenever the rules break, the tail catches up until it is legal again.',
    trigger: ['longest subarray with at most k', 'contiguous stretch', 'longest substring without repeating', 'shortest window that contains'],
    skeleton: `def longest(stock, k):
    best = left = bad = 0
    for right, s in enumerate(stock):
        if s == 0:
            bad += 1
        while bad > k:               # window too dirty
            if stock[left] == 0:
                bad -= 1
            left += 1
        best = max(best, right - left + 1)
    return best`,
    complexity: 'O(n) time, O(1) space',
    trap: 'Measuring the length before the while loop has repaired the window, or using if instead of while.',
    mnemonic: 'Head eats, tail fixes. Never the other way round.',
    glyph: `  L        R
. [x x . x x] .
  tail <-- head
  shrink while bad > k`,
  },
  {
    id: 'ladder',
    lessonId: 'count_balanced_windows',
    name: 'The Ladder',
    hook: 'Climb with a running total. Two rungs at the same height mean the stretch between them netted zero.',
    trigger: ['count subarrays with sum k', 'balanced / equal numbers of', 'sum of a range', 'subarray divisible by'],
    skeleton: `from collections import Counter

def count_sum_k(nums, k):
    seen = Counter({0: 1})   # empty prefix
    run = total = 0
    for x in nums:
        run += x
        total += seen[run - k]
        seen[run] += 1
    return total`,
    complexity: 'O(n) time, O(n) space',
    trap: 'Forgetting to seed the dictionary with {0: 1}, which loses every subarray that starts at index 0.',
    mnemonic: 'Same rung twice means you went nowhere. Count it.',
    glyph: `  run: 0 1 3 3 4
             ^---^
  3 seen twice
  -> the stretch sums to 0`,
  },
  {
    id: 'bouncer',
    lessonId: 'days_until_cheaper',
    name: 'The Bouncer',
    hook: 'A queue at the door; each newcomer throws out everyone they beat, and the thrown-out finally learn their answer.',
    trigger: ['next greater / smaller element', 'how many days until warmer', 'nearest value to the right', 'span of consecutive days'],
    skeleton: `def days_until_cheaper(p):
    ans = [0] * len(p)
    stack = []                       # indices, waiting
    for i, x in enumerate(p):
        while stack and x < p[stack[-1]]:
            j = stack.pop()
            ans[j] = i - j
        stack.append(i)
    return ans`,
    complexity: 'O(n) time, since each index is pushed and popped once',
    trap: 'Storing values instead of indices, so you cannot compute the distance. Or using the wrong comparison direction.',
    mnemonic: 'The stack holds everyone still waiting for good news.',
    glyph: `  9  [stack]
  6    |8|
  3    |5|  <- new 4 evicts 5
   ... |3|    until it is outranked`,
  },
  {
    id: 'guess',
    lessonId: 'min_server_speed',
    name: 'Guess the Number',
    hook: 'Do not search the answers by hand. Pick a guess, ask "does it work?", and halve the range.',
    trigger: ['minimum speed / capacity such that', 'smallest x that makes it feasible', 'maximize the minimum', 'finish within h hours'],
    skeleton: `def min_speed(jobs, hours):
    lo, hi = 1, max(jobs)
    while lo < hi:
        mid = (lo + hi) // 2
        if sum((j + mid - 1) // mid for j in jobs) <= hours:
            hi = mid          # works: try smaller
        else:
            lo = mid + 1      # fails: go bigger
    return lo`,
    complexity: 'O(n log M) where M is the answer range',
    trap: 'Infinite loop from hi = mid - 1 or lo = mid mixed with the wrong midpoint. Pick one template and keep it.',
    mnemonic: 'Yes, so go lower. No, so go higher. Repeat until bored.',
    glyph: `no no no | yes yes yes
         ^
   smallest yes  -> answer`,
  },
  {
    id: 'ripples',
    lessonId: 'farthest_from_warehouse',
    name: 'Ripples',
    hook: 'Drop a pebble in every warehouse at once. The ring that reaches a house last is the answer.',
    trigger: ['shortest distance on a grid', 'nearest source for every cell', 'minimum steps / spreads each minute', 'farthest from any'],
    skeleton: `from collections import deque

def spread(grid):
    R, C = len(grid), len(grid[0])
    dist = [[-1] * C for _ in range(R)]
    q = deque()
    for r in range(R):
        for c in range(C):
            if grid[r][c] == 'W':
                dist[r][c] = 0
                q.append((r, c))
    while q:
        r, c = q.popleft()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C and dist[nr][nc] == -1 and grid[nr][nc] == '.':
                dist[nr][nc] = dist[r][c] + 1
                q.append((nr, nc))
    return dist`,
    complexity: 'O(R * C) time and space',
    trap: 'Marking cells visited when you pop them instead of when you push them, or starting one BFS per source.',
    mnemonic: 'One queue, many pebbles, no repeats.',
    glyph: `. 2 1 2 .
2 1 W 1 2
. 2 1 2 .
 ring 0, 1, 2 ...`,
  },
];

export type ReviewState = Record<string, { box: number; due: number }>; // Leitner boxes 1..5

const DAY = 24 * 60 * 60 * 1000;
const GAPS_DAYS = [0, 1, 2, 4, 8, 16]; // index = box; box 1 = tomorrow

/** When a card in this Leitner box should come back (ms timestamp). */
export function nextDue(box: number, now: number): number {
  const b = Math.min(5, Math.max(1, Math.round(box)));
  return now + GAPS_DAYS[b] * DAY;
}

/** Short problem one-liners for review mode, keyed by card id. */
export const PROMPTS: Record<string, string[]> = {
  tally: ['Which three products sold the most this week?', 'Which word shows up most often?'],
  matchmaker: ['How many pairs of shipments have a combined weight divisible by m?', 'Count index pairs whose values add up to a target.'],
  zipper: ['Merge all overlapping delivery windows.', 'What is the fewest blocks that cover every meeting?'],
  hungry: ['Fill a truck of limited size with the most total units.', 'Pick at most k jobs for the biggest payout.'],
  'picture-frame': ['Choose k servers whose loads are as close together as possible.', 'Smallest gap between the largest and smallest of any k values?'],
  caterpillar: ['Longest stretch of days with at most k bad days?', 'Longest substring with no repeated character?'],
  ladder: ['How many stretches add up to exactly k?', 'Count windows with equal numbers of ins and outs.'],
  bouncer: ['For each day, how long until a cheaper price?', 'For each temperature, how many days until a warmer one?'],
  guess: ['Slowest server speed that still finishes every job in h hours?', 'Smallest capacity that ships everything within d days?'],
  ripples: ['How far is the farthest customer from any warehouse?', 'How many minutes until the whole grid is infected?'],
};
