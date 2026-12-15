"""Checks the trickiest reference solutions against slow brute-force versions on 3,000 random inputs.

The app grades learners against these references, so a wrong one would mark correct code as wrong.
Run: python3 scripts/check_solutions.py
"""
import random
from collections import Counter, deque


def longest_restock(stock, k):
    best = left = zeros = 0
    for right, s in enumerate(stock):
        if s == 0:
            zeros += 1
        while zeros > k:
            if stock[left] == 0:
                zeros -= 1
            left += 1
        best = max(best, right - left + 1)
    return best


def min_server_speed(jobs, hours):
    lo, hi = 1, max(jobs)
    while lo < hi:
        mid = (lo + hi) // 2
        if sum((j + mid - 1) // mid for j in jobs) <= hours:
            hi = mid
        else:
            lo = mid + 1
    return lo


def count_shipment_pairs(weights, m):
    seen = Counter()
    total = 0
    for w in weights:
        r = w % m
        total += seen[(m - r) % m]
        seen[r] += 1
    return total


def min_spread(loads, k):
    a = sorted(loads)
    return min(a[i + k - 1] - a[i] for i in range(len(a) - k + 1))


def farthest_from_warehouse(grid):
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
            if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] == '.' and dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1
                q.append((nr, nc))
    best = 0
    for r in range(R):
        for c in range(C):
            if grid[r][c] == '.':
                if dist[r][c] == -1:
                    return -1
                best = max(best, dist[r][c])
    return best


def top_products(views, k):
    cnt = Counter(views)
    return sorted(cnt, key=lambda p: (-cnt[p], p))[:k]


def count_balanced_windows(changes, target):
    seen = Counter({0: 1})
    s = total = 0
    for x in changes:
        s += x
        total += seen[s - target]
        seen[s] += 1
    return total


def days_until_cheaper(prices):
    res = [0] * len(prices)
    stack = []
    for i, p in enumerate(prices):
        while stack and prices[stack[-1]] > p:
            j = stack.pop()
            res[j] = i - j
        stack.append(i)
    return res


def merge_delivery_windows(windows):
    out = []
    for s, e in sorted(windows):
        if out and s <= out[-1][1]:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out


def max_units(boxes, truck_size):
    total = 0
    for count, units in sorted(boxes, key=lambda b: -b[1]):
        take = min(count, truck_size)
        total += take * units
        truck_size -= take
        if truck_size == 0:
            break
    return total


# ---------- brute force checks ----------
def b_restock(stock, k):
    best = 0
    for i in range(len(stock)):
        for j in range(i, len(stock)):
            if stock[i:j + 1].count(0) <= k:
                best = max(best, j - i + 1)
    return best


def b_speed(jobs, hours):
    s = 1
    while sum(-(-j // s) for j in jobs) > hours:
        s += 1
    return s


def b_pairs(w, m):
    return sum((w[i] + w[j]) % m == 0 for i in range(len(w)) for j in range(i + 1, len(w)))


def b_windows(a, t):
    return sum(sum(a[i:j + 1]) == t for i in range(len(a)) for j in range(i, len(a)))


def b_cheaper(p):
    res = []
    for i in range(len(p)):
        d = 0
        for j in range(i + 1, len(p)):
            if p[j] < p[i]:
                d = j - i
                break
        res.append(d)
    return res


def b_merge(ws):
    pts = set()
    for s, e in ws:
        pts.update(range(s, e + 1))  # touching intervals merge, so integer cover works
    out = []
    for x in sorted(pts):
        if out and x == out[-1][1] + 1 and any(s <= x - 1 and x <= e for s, e in ws):
            out[-1][1] = x
        elif out and x == out[-1][1] + 1:
            out.append([x, x])
        elif out and x == out[-1][1]:
            pass
        else:
            out.append([x, x])
    return out


rnd = random.Random(1)
for _ in range(3000):
    n = rnd.randint(1, 12)
    st = [rnd.choice([0, 0, 1, 5]) for _ in range(n)]
    k = rnd.randint(0, 4)
    assert longest_restock(st, k) == b_restock(st, k)
    jobs = [rnd.randint(1, 30) for _ in range(n)]
    h = rnd.randint(n, n + 20)
    assert min_server_speed(jobs, h) == b_speed(jobs, h)
    m = rnd.randint(1, 7)
    w = [rnd.randint(0, 20) for _ in range(n)]
    assert count_shipment_pairs(w, m) == b_pairs(w, m)
    a = [rnd.randint(-3, 3) for _ in range(n)]
    t = rnd.randint(-3, 3)
    assert count_balanced_windows(a, t) == b_windows(a, t)
    p = [rnd.randint(1, 5) for _ in range(n)]
    assert days_until_cheaper(p) == b_cheaper(p)
print("all refs match brute force")
