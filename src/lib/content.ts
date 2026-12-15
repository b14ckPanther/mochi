// @ts-nocheck
/* Content ported from the first version. Data only. */

const esc=(s:any)=>String(s).replace(/[&<>]/g,(c:string)=>({'&':'&amp;','<':'&lt;','>':'&gt;'} as any)[c]);
function cells(a:any[]){return '<div class="cells">'+a.map((c:any)=>`<div class="cell ${c.cls||''}">${esc(c.v)}${c.sub?`<small>${c.sub}</small>`:''}</div>`).join('')+'</div>'}
function grid(rows:any[][]){return `<div class="cell-grid" style="grid-template-columns:repeat(${rows[0].length},44px)">`+rows.flat().map((c:any)=>`<div class="cell ${c.cls||''}">${esc(c.v)}</div>`).join('')+'</div>'}

export const REFS: Record<string,string> = {"longest_restock": "import random\nfrom collections import Counter, deque\ndef longest_restock(stock, k):\n    best = left = zeros = 0\n    for right, s in enumerate(stock):\n        if s == 0:\n            zeros += 1\n        while zeros > k:\n            if stock[left] == 0:\n                zeros -= 1\n            left += 1\n        best = max(best, right - left + 1)\n    return best\n", "min_server_speed": "import random\nfrom collections import Counter, deque\ndef min_server_speed(jobs, hours):\n    lo, hi = 1, max(jobs)\n    while lo < hi:\n        mid = (lo + hi) // 2\n        if sum((j + mid - 1) // mid for j in jobs) <= hours:\n            hi = mid\n        else:\n            lo = mid + 1\n    return lo\n", "count_shipment_pairs": "import random\nfrom collections import Counter, deque\ndef count_shipment_pairs(weights, m):\n    seen = Counter()\n    total = 0\n    for w in weights:\n        r = w % m\n        total += seen[(m - r) % m]\n        seen[r] += 1\n    return total\n", "min_spread": "import random\nfrom collections import Counter, deque\ndef min_spread(loads, k):\n    a = sorted(loads)\n    return min(a[i + k - 1] - a[i] for i in range(len(a) - k + 1))\n", "farthest_from_warehouse": "import random\nfrom collections import Counter, deque\ndef farthest_from_warehouse(grid):\n    R, C = len(grid), len(grid[0])\n    dist = [[-1] * C for _ in range(R)]\n    q = deque()\n    for r in range(R):\n        for c in range(C):\n            if grid[r][c] == 'W':\n                dist[r][c] = 0\n                q.append((r, c))\n    while q:\n        r, c = q.popleft()\n        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):\n            nr, nc = r + dr, c + dc\n            if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] == '.' and dist[nr][nc] == -1:\n                dist[nr][nc] = dist[r][c] + 1\n                q.append((nr, nc))\n    best = 0\n    for r in range(R):\n        for c in range(C):\n            if grid[r][c] == '.':\n                if dist[r][c] == -1:\n                    return -1\n                best = max(best, dist[r][c])\n    return best\n", "top_products": "import random\nfrom collections import Counter, deque\ndef top_products(views, k):\n    cnt = Counter(views)\n    return sorted(cnt, key=lambda p: (-cnt[p], p))[:k]\n", "count_balanced_windows": "import random\nfrom collections import Counter, deque\ndef count_balanced_windows(changes, target):\n    seen = Counter({0: 1})\n    s = total = 0\n    for x in changes:\n        s += x\n        total += seen[s - target]\n        seen[s] += 1\n    return total\n", "days_until_cheaper": "import random\nfrom collections import Counter, deque\ndef days_until_cheaper(prices):\n    res = [0] * len(prices)\n    stack = []\n    for i, p in enumerate(prices):\n        while stack and prices[stack[-1]] > p:\n            j = stack.pop()\n            res[j] = i - j\n        stack.append(i)\n    return res\n", "merge_delivery_windows": "import random\nfrom collections import Counter, deque\ndef merge_delivery_windows(windows):\n    out = []\n    for s, e in sorted(windows):\n        if out and s <= out[-1][1]:\n            out[-1][1] = max(out[-1][1], e)\n        else:\n            out.append([s, e])\n    return out\n", "max_units": "import random\nfrom collections import Counter, deque\ndef max_units(boxes, truck_size):\n    total = 0\n    for count, units in sorted(boxes, key=lambda b: -b[1]):\n        take = min(count, truck_size)\n        total += take * units\n        truck_size -= take\n        if truck_size == 0:\n            break\n    return total\n"};
/* ---------------- lessons ---------------- */
export const LESSONS: any[] = [
{
 id:'top_products', n:1, title:'Trending products', pattern:'Counting with a dictionary', diff:'Medium', like:{n:692, title:'Top K Frequent Words', slug:'top-k-frequent-words'},
 why:`Almost every Amazon problem starts by counting something: clicks, orders, items. If you can count fast with a dictionary, you've solved half of most problems.`,
 idea:`<p>Think of a dictionary like a notebook. Every time you see a product, you find its page and add one tick. You never re-count from the start. You read the list once, so it's <b>O(n)</b>.</p>
 <p>Python gives you <code>Counter</code>, which does the notebook for you. Then you sort the names by two things: most views first, and if there's a tie, alphabetical order. You do that with a sort key: <code>key=lambda p: (-count[p], p)</code>. The minus sign flips "small first" into "big first".</p>`,
 statement:`<p>Amazon logs every product page view as the product's name. Given the list <code>views</code> and a number <code>k</code>, return the <b>k most viewed products</b>, most viewed first. If two products have the same number of views, the one that comes first alphabetically goes first.</p>
<pre>top_products(["echo","kindle","echo","fire","kindle","echo"], 2)
→ ["echo", "kindle"]

top_products(["b","a","c","a","b","c"], 2)
→ ["a", "b"]      # all tied at 2, so alphabetical</pre>
<p><b>Constraints:</b> 1 ≤ len(views) ≤ 10<sup>5</sup>, 1 ≤ k ≤ number of different products.</p>`,
 stub:`def top_products(views, k):\n    # your code here\n    pass\n`,
 quiz:{q:`Two products both have 5 views: "zoom" and "alexa". Which comes first in the answer?`,
   opts:[`"zoom", because it was seen first`,`"alexa", because ties go alphabetical`,`It doesn't matter`],ans:1,
   why:`The tie-break rule is alphabetical, so "alexa" wins. In an OA, tie rules are where most hidden tests fail. Always read them twice.`},
 hints:[`Count first. <code>from collections import Counter</code> then <code>cnt = Counter(views)</code>.`,
   `Sort the product names, not the views list: <code>sorted(cnt, key=...)</code>.`,
   `The key is <code>lambda p: (-cnt[p], p)</code>. Then take the first k with <code>[:k]</code>.`],
 samples:[`(["echo","kindle","echo","fire","kindle","echo"], 2)`,`(["b","a","c","a","b","c"], 2)`],
 gen:`def gen(r):
    t=[]
    names=["p"+str(i) for i in range(40)]
    for _ in range(6):
        v=[r.choice(names[:r.randint(1,40)]) for _ in range(r.randint(1,60))]
        t.append((v, r.randint(1,len(set(v)))))
    t.append((["only"],1))
    t.append((["x","y","z"],3))
    names=["item"+str(i) for i in range(800)]
    v=[r.choice(names) for _ in range(100000)]
    t.append((v, 25))
    return t`,
 trace(){ const v=["echo","kindle","echo","fire","kindle","echo"]; const c={}; const S=[];
   S.push({html:cells(v.map(x=>({v:x}))),vars:'count = {}',say:`We'll read the list once, left to right, and keep a tally.`});
   v.forEach((x,i)=>{c[x]=(c[x]||0)+1; S.push({html:cells(v.map((y,j)=>({v:y,cls:j===i?'cur':j<i?'dim':''}))),vars:'count = '+JSON.stringify(c),say:`See "${x}" → its tally goes up to ${c[x]}. We never look back.`});});
   const order=Object.keys(c).sort((a,b)=>c[b]-c[a]||a.localeCompare(b));
   S.push({html:cells(order.map((x,i)=>({v:x+' ('+c[x]+')',cls:i<2?'hit':'dim'}))),vars:'sorted by (-count, name)\nanswer = '+JSON.stringify(order.slice(0,2)),say:`Sort by most views, then alphabetical. Keep the first k = 2. Done: one pass plus one sort.`});
   return S;}
},
{
 id:'count_shipment_pairs', n:2, title:'Matching shipments', pattern:'Dictionary of complements', diff:'Medium', like:{n:1010, title:'Pairs of Songs With Total Durations Divisible by 60', slug:'pairs-of-songs-with-total-durations-divisible-by-60'},
 why:`"Count pairs that add up to something" is a classic Amazon OA shape (Two Sum family). The brute force is two loops, O(n²), and it times out on 10⁵ items. The trick turns it into one pass.`,
 idea:`<p>Instead of comparing every pair, walk through the list once and ask: <b>"how many earlier items would complete me?"</b></p>
 <p>Two weights add up to a multiple of <code>m</code> when their <b>remainders</b> add up to <code>m</code> (or both are 0). So for each weight, compute <code>r = w % m</code>. The partner remainder it needs is <code>(m - r) % m</code>. Look up how many earlier weights had that remainder, add it to the total, then record your own remainder.</p>`,
 statement:`<p>A truck takes shipments in pairs. A pair <code>(i, j)</code> with <code>i &lt; j</code> fits perfectly when <code>weights[i] + weights[j]</code> is divisible by <code>m</code>. Return how many pairs fit perfectly.</p>
<pre>count_shipment_pairs([2, 4, 1, 5, 3], 3)
→ 4      # (2,4) (2,1) (4,5) (1,5)

count_shipment_pairs([3, 6, 9], 3)
→ 3</pre>
<p><b>Constraints:</b> 1 ≤ len(weights) ≤ 10<sup>5</sup>, 0 ≤ weights[i] ≤ 10<sup>9</sup>, 1 ≤ m ≤ 10<sup>5</sup>.</p>`,
 stub:`def count_shipment_pairs(weights, m):\n    # your code here\n    pass\n`,
 quiz:{q:`m = 5. A weight has remainder 2. Which remainder does its partner need?`,opts:['2','3','5','0'],ans:1,
   why:`2 + 3 = 5, a multiple of 5. In general the partner is (m - r) % m. The "% m" handles r = 0, whose partner is also 0.`},
 hints:[`Keep a Counter of remainders you've already seen.`,
   `For each w: <code>r = w % m</code>, then <code>total += seen[(m - r) % m]</code>.`,
   `Only after adding, do <code>seen[r] += 1</code>. If you add yourself first, you'd pair an item with itself.`],
 samples:[`([2, 4, 1, 5, 3], 3)`,`([3, 6, 9], 3)`],
 gen:`def gen(r):
    t=[]
    for _ in range(7):
        n=r.randint(1,40); t.append(([r.randint(0,50) for _ in range(n)], r.randint(1,8)))
    t.append(([7],4))
    t.append(([5,5,5,5],1))
    t.append(([r.randint(0,10**9) for _ in range(100000)], 1000))
    return t`,
 trace(){ const w=[2,4,1,5,3],m=3; const seen={}; let tot=0; const S=[];
   S.push({html:cells(w.map(x=>({v:x}))),vars:'m = 3   seen = {}   total = 0',say:`Each weight looks for earlier partners whose remainder completes it to a multiple of 3.`});
   w.forEach((x,i)=>{const r=x%m,need=(m-r)%m,add=seen[need]||0; tot+=add; seen[r]=(seen[r]||0)+1;
     S.push({html:cells(w.map((y,j)=>({v:y,cls:j===i?'cur':(j<i&&y%m===need&&add)?'hit':j<i?'':'dim'}))),vars:`r = ${x}%3 = ${r}   needs remainder ${need}\nseen = ${JSON.stringify(seen)}   total = ${tot}`,say:add?`${add} earlier item${add>1?'s':''} had remainder ${need}, so ${add} new pair${add>1?'s':''}.`:`Nobody earlier has remainder ${need} yet. Just record remainder ${r}.`});});
   S.push({html:cells(w.map(x=>({v:x,cls:'hit'}))),vars:'answer = '+tot,say:`One pass, O(n). The two-loop version would do about 5 billion checks at n = 10⁵.`});return S;}
},
{
 id:'merge_delivery_windows', n:3, title:'Delivery windows', pattern:'Sort, then sweep', diff:'Medium', like:{n:56, title:'Merge Intervals', slug:'merge-intervals'},
 why:`Interval problems (meetings, delivery slots, server uptime) are Amazon favourites. The move is almost always: sort by start, then walk once.`,
 idea:`<p>Once windows are sorted by start time, a window can only overlap the <b>last window you kept</b>. So you compare each new window with the end of the last one.</p>
 <p>If it starts before (or exactly when) the last one ends, stretch the last one's end. Otherwise it's a new separate window. Sorting costs O(n log n), the walk is O(n).</p>`,
 statement:`<p>Customers pick delivery windows <code>[start, end]</code>. Windows that overlap <b>or touch</b> (one ends exactly when the next starts) should be merged. Return the merged windows sorted by start.</p>
<pre>merge_delivery_windows([[1,3],[2,6],[8,10],[15,18]])
→ [[1,6],[8,10],[15,18]]

merge_delivery_windows([[1,4],[4,5]])
→ [[1,5]]          # touching counts</pre>
<p><b>Constraints:</b> 1 ≤ len(windows) ≤ 10<sup>5</sup>, 0 ≤ start ≤ end ≤ 10<sup>9</sup>. Input is not sorted.</p>`,
 stub:`def merge_delivery_windows(windows):\n    # your code here\n    pass\n`,
 quiz:{q:`Kept so far: [1, 10]. Next window: [2, 5]. What happens?`,opts:[`New window [2,5] is added`,`Merged, the result stays [1,10]`,`Merged into [1,5]`],ans:1,
   why:`[2,5] is fully inside. The end becomes max(10, 5) = 10. Forgetting the max() and writing end = 5 is the most common bug here.`},
 hints:[`<code>for s, e in sorted(windows):</code> sorts by start automatically.`,
   `Keep <code>out = []</code>. If <code>out</code> is not empty and <code>s &lt;= out[-1][1]</code>, they merge.`,
   `When merging: <code>out[-1][1] = max(out[-1][1], e)</code>. Otherwise <code>out.append([s, e])</code>.`],
 samples:[`([[1,3],[2,6],[8,10],[15,18]],)`,`([[1,4],[4,5]],)`],
 gen:`def gen(r):
    t=[]
    for _ in range(7):
        w=[]
        for _ in range(r.randint(1,15)):
            s=r.randint(0,40); w.append([s, s+r.randint(0,8)])
        t.append((w,))
    t.append(([[5,5]],))
    t.append(([[1,10],[2,3],[4,5]],))
    w=[]
    for _ in range(100000):
        s=r.randint(0,10**9); w.append([s, min(10**9, s+r.randint(0,20000))])
    t.append((w,))
    return t`,
 trace(){ const w=[[8,10],[1,3],[15,18],[2,6]]; const s=[...w].sort((a,b)=>a[0]-b[0]); const out=[]; const S=[];
   const show=(i)=>cells(s.map((x,j)=>({v:'['+x+']',cls:j===i?'cur':j<i?'dim':''})));
   S.push({html:cells(w.map(x=>({v:'['+x+']'}))),vars:'unsorted input',say:`Step 1 is always the same: sort by start.`});
   S.push({html:show(-1),vars:'sorted',say:`Now any overlap can only be with the window we kept last.`});
   s.forEach((x,i)=>{let msg; if(out.length&&x[0]<=out[out.length-1][1]){const o=out[out.length-1][1];out[out.length-1][1]=Math.max(o,x[1]);msg=`${x[0]} ≤ ${o}, so it overlaps. Stretch the end to max(${o}, ${x[1]}) = ${out[out.length-1][1]}.`}else{out.push([...x]);msg=out.length===1?`First window, keep it.`:`${x[0]} is after the last end, so it's a separate window.`}
     S.push({html:show(i),vars:'out = '+JSON.stringify(out),say:msg});});
   return S;}
},
{
 id:'max_units', n:4, title:'Load the truck', pattern:'Greedy after sorting', diff:'Easy', like:{n:1710, title:'Maximum Units on a Truck', slug:'maximum-units-on-a-truck'},
 why:`This one is a known Amazon OA question in spirit. Greedy means: at every step, take the best thing available right now, and it turns out to be optimal overall.`,
 idea:`<p>Every slot on the truck is equal, so fill slots with the boxes worth the most units first. Sort box types by units per box, biggest first, then take as many as fit.</p>
 <p>When does greedy work? When taking the best item now never blocks a better choice later. Here each box uses one slot, so it's safe.</p>`,
 statement:`<p>You have box types <code>boxes[i] = [count, units]</code>: there are <code>count</code> boxes of that type, each holding <code>units</code> units. The truck carries at most <code>truck_size</code> boxes. Return the maximum total units you can load.</p>
<pre>max_units([[1,3],[2,2],[3,1]], 4)
→ 8          # 1×3 + 2×2 + 1×1

max_units([[5,10],[2,5],[4,7],[3,9]], 10)
→ 91</pre>
<p><b>Constraints:</b> 1 ≤ len(boxes) ≤ 10<sup>5</sup>, 1 ≤ count, units ≤ 1000, 1 ≤ truck_size ≤ 10<sup>6</sup>.</p>`,
 stub:`def max_units(boxes, truck_size):\n    # your code here\n    pass\n`,
 quiz:{q:`Truck has 3 slots left. Best remaining type is [5 boxes, 4 units]. How many do you take?`,opts:['5','3','0'],ans:1,
   why:`min(count, slots left) = min(5, 3) = 3. Then the truck is full and you stop.`},
 hints:[`Sort by units, biggest first: <code>sorted(boxes, key=lambda b: -b[1])</code>.`,
   `For each type: <code>take = min(count, truck_size)</code>, add <code>take * units</code>, subtract from truck_size.`,
   `Stop when truck_size hits 0. If boxes run out first, just return what you have.`],
 samples:[`([[1,3],[2,2],[3,1]], 4)`,`([[5,10],[2,5],[4,7],[3,9]], 10)`],
 gen:`def gen(r):
    t=[]
    for _ in range(7):
        b=[[r.randint(1,10),r.randint(1,20)] for _ in range(r.randint(1,10))]
        t.append((b, r.randint(1,60)))
    t.append(([[1,1]],100))
    t.append(([[r.randint(1,1000),r.randint(1,1000)] for _ in range(100000)], 10**6))
    return t`,
 trace(){ const b=[[1,3],[2,2],[3,1]]; let room=4,tot=0; const S=[];
   S.push({html:cells(b.map(x=>({v:x[0]+'×'+x[1]+'u'}))),vars:'truck slots = 4',say:`Sorted by units per box, biggest first (already sorted here).`});
   for(let i=0;i<b.length&&room>0;i++){const t=Math.min(b[i][0],room);tot+=t*b[i][1];room-=t;
     S.push({html:cells(b.map((x,j)=>({v:x[0]+'×'+x[1]+'u',cls:j===i?'cur':j<i?'hit':''}))),vars:`take ${t} × ${b[i][1]} units\ntotal = ${tot}   slots left = ${room}`,say:room?`Take all ${t} of them, room left.`:`Only ${t} fit. Truck is full, stop.`});}
   return S;}
},
{
 id:'min_spread', n:5, title:'Balanced servers', pattern:'Sort + fixed window', diff:'Easy', like:{n:1984, title:'Minimum Difference Between Highest and Lowest of K Scores', slug:'minimum-difference-between-highest-and-lowest-of-k-scores'},
 why:`"Pick k items to minimise the difference" looks like you need every combination. Sorting makes it a simple window.`,
 idea:`<p>After sorting, the k values with the smallest spread are always <b>k neighbours</b> in the sorted list. Skipping a value in the middle can only make the spread bigger.</p>
 <p>So slide a window of size k and check <code>a[i+k-1] - a[i]</code>. Take the smallest.</p>`,
 statement:`<p>Server <code>i</code> has load <code>loads[i]</code>. Pick exactly <code>k</code> servers for a cluster so that the difference between the highest and lowest load in the cluster is as small as possible. Return that smallest difference.</p>
<pre>min_spread([9, 4, 1, 7], 2)
→ 2        # pick 7 and 9

min_spread([10, 100, 300, 200, 1000, 20, 30], 3)
→ 20       # 10, 20, 30</pre>
<p><b>Constraints:</b> 1 ≤ k ≤ len(loads) ≤ 10<sup>5</sup>, 0 ≤ loads[i] ≤ 10<sup>9</sup>.</p>`,
 stub:`def min_spread(loads, k):\n    # your code here\n    pass\n`,
 quiz:{q:`What's the answer when k = 1?`,opts:['The smallest load','0','It depends'],ans:1,
   why:`One server: highest = lowest, so the spread is 0. Edge cases like this are always in the hidden tests.`},
 hints:[`<code>a = sorted(loads)</code>.`,`Windows start at i = 0 … len(a) - k.`,`<code>min(a[i+k-1] - a[i] for i in range(len(a)-k+1))</code>`],
 samples:[`([9, 4, 1, 7], 2)`,`([10, 100, 300, 200, 1000, 20, 30], 3)`],
 gen:`def gen(r):
    t=[]
    for _ in range(7):
        n=r.randint(1,30); t.append(([r.randint(0,100) for _ in range(n)], r.randint(1,n)))
    t.append(([5],1))
    t.append(([3,3,3],3))
    t.append(([r.randint(0,10**9) for _ in range(100000)], 500))
    return t`,
 trace(){ const a=[1,4,7,9],k=2; let best=Infinity; const S=[];
   S.push({html:cells([9,4,1,7].map(x=>({v:x}))),vars:'k = 2',say:`Sort first.`});
   for(let i=0;i+k-1<a.length;i++){const d=a[i+k-1]-a[i];best=Math.min(best,d);
     S.push({html:cells(a.map((x,j)=>({v:x,cls:j>=i&&j<i+k?'win':''}))),vars:`window [${a.slice(i,i+k)}]  spread = ${d}\nbest = ${best}`,say:`Neighbours ${a[i]} and ${a[i+k-1]}: spread ${d}.`});}
   return S;}
},
{
 id:'longest_restock', n:6, title:'Warehouse restock', pattern:'Sliding window', diff:'Medium', like:{n:1004, title:'Max Consecutive Ones III', slug:'max-consecutive-ones-iii'},
 why:`Sliding window is probably the single most common Amazon OA pattern. Whenever you see "longest / shortest contiguous stretch where some rule holds", think window.`,
 idea:`<p>Keep two pointers, <code>left</code> and <code>right</code>. Move <code>right</code> forward one step at a time to grow the window. If the window breaks the rule (more than k empty days), move <code>left</code> forward until it's valid again.</p>
 <p>Each pointer only moves forward, so the whole thing is <b>O(n)</b>, even though there's a loop inside a loop. That's the key insight to say out loud in an interview.</p>`,
 statement:`<p><code>stock[i]</code> is a shelf's stock on day <code>i</code>. A day with <code>0</code> is an empty day. You can send a restock truck on at most <code>k</code> empty days, which turns them into stocked days. Return the length of the longest run of consecutive stocked days you can create.</p>
<pre>longest_restock([3, 0, 2, 0, 0, 5, 1], 2)
→ 5        # restock days 3 and 4 → days 2..6

longest_restock([0, 0, 0], 0)
→ 0</pre>
<p><b>Constraints:</b> 1 ≤ len(stock) ≤ 10<sup>5</sup>, 0 ≤ k ≤ len(stock).</p>`,
 stub:`def longest_restock(stock, k):\n    # your code here\n    pass\n`,
 quiz:{q:`Why is this O(n) even though there's a while-loop inside the for-loop?`,opts:[`Because the while-loop runs only once`,`Because left only moves forward, so it moves at most n times in total`,`It's actually O(n²)`],ans:1,
   why:`Across the whole run, left moves at most n steps total. So the work is about 2n steps. Saying this out loud is exactly what an interviewer wants to hear.`},
 hints:[`Track <code>zeros</code> = number of empty days inside the window.`,
   `When you add <code>stock[right]</code> and it's 0, zeros += 1. Then <code>while zeros &gt; k:</code> move left (and if stock[left] was 0, zeros -= 1).`,
   `After the while-loop the window is valid: <code>best = max(best, right - left + 1)</code>.`],
 samples:[`([3, 0, 2, 0, 0, 5, 1], 2)`,`([0, 0, 0], 0)`],
 gen:`def gen(r):
    t=[]
    for _ in range(7):
        n=r.randint(1,30); t.append(([r.choice([0,0,1,4,9]) for _ in range(n)], r.randint(0,n)))
    t.append(([5,5,5],0))
    t.append(([0],1))
    t.append(([r.choice([0,0,0,1,2,3]) for _ in range(100000)], 700))
    return t`,
 trace(){ const s=[3,0,2,0,0,5,1],k=2; let L=0,z=0,best=0; const S=[];
   const show=(R,msg)=>S.push({html:cells(s.map((x,j)=>({v:x,cls:j===R?'cur':(j>=L&&j<=R)?(x===0?'bad':'win'):'',sub:j===L?'L':j===R?'R':''}))),vars:`left = ${L}   right = ${R}   zeros in window = ${z}\nbest = ${best}`,say:msg});
   S.push({html:cells(s.map(x=>({v:x}))),vars:'k = 2',say:`Red cells will be empty days inside our window. We may have at most 2.`});
   for(let R=0;R<s.length;R++){if(s[R]===0)z++; let moved=false; while(z>k){if(s[L]===0)z--;L++;moved=true;}
     best=Math.max(best,R-L+1); show(R,moved?`Too many empty days, so left moved forward to ${L}. Window is valid again, length ${R-L+1}.`:`Grow right to ${R}. Window [${L}..${R}] is valid, length ${R-L+1}.`);}
   return S;}
},
{
 id:'count_balanced_windows', n:7, title:'Inventory balance', pattern:'Prefix sums + dictionary', diff:'Medium', like:{n:560, title:'Subarray Sum Equals K', slug:'subarray-sum-equals-k'},
 why:`When numbers can be negative, sliding window stops working. Prefix sums are the fix, and Amazon likes to test whether you notice that.`,
 idea:`<p>Let <code>prefix</code> be the running total. The sum of a stretch from i to j equals <code>prefix[j] - prefix[i-1]</code>. So a stretch sums to target when an <b>earlier</b> running total equals <code>current - target</code>.</p>
 <p>Keep a dictionary of how many times each running total has appeared. Start it with <code>{0: 1}</code> so stretches that start at index 0 are counted.</p>`,
 statement:`<p><code>changes[i]</code> is the net stock change on day <code>i</code> (it can be negative). Count the number of contiguous stretches of days whose total change is exactly <code>target</code>.</p>
<pre>count_balanced_windows([1, 1, 1], 2)
→ 2

count_balanced_windows([3, -1, -2, 4, -4], 0)
→ 3     # [3,-1,-2], [-1,-2,4,-4]... and [4,-4]</pre>
<p><b>Constraints:</b> 1 ≤ len(changes) ≤ 10<sup>5</sup>, −1000 ≤ changes[i] ≤ 1000.</p>`,
 stub:`def count_balanced_windows(changes, target):\n    # your code here\n    pass\n`,
 quiz:{q:`Why doesn't the sliding window from lesson 6 work here?`,opts:[`Because the list is too long`,`Because negative numbers mean growing the window can make the sum smaller`,`It does work`],ans:1,
   why:`Sliding window needs "growing only adds". With negatives, you can't decide which way to move. Prefix sums don't care about signs.`},
 hints:[`<code>seen = Counter({0: 1})</code>, <code>s = 0</code>, <code>total = 0</code>.`,
   `For each x: <code>s += x</code>, then <code>total += seen[s - target]</code>.`,`Then record it: <code>seen[s] += 1</code>.`],
 samples:[`([1, 1, 1], 2)`,`([3, -1, -2, 4, -4], 0)`],
 gen:`def gen(r):
    t=[]
    for _ in range(7):
        n=r.randint(1,30); t.append(([r.randint(-3,3) for _ in range(n)], r.randint(-3,3)))
    t.append(([0,0,0],0))
    t.append(([5],5))
    t.append(([r.randint(-5,5) for _ in range(100000)], 3))
    return t`,
 trace(){ const a=[3,-1,-2,4,-4],T=0; const seen={0:1}; let s=0,tot=0; const S=[];
   S.push({html:cells(a.map(x=>({v:x}))),vars:'seen = {0: 1}   running = 0   total = 0',say:`The {0: 1} means "before we start, the running total was 0, once".`});
   a.forEach((x,i)=>{s+=x;const add=seen[s-T]||0;tot+=add;seen[s]=(seen[s]||0)+1;
     S.push({html:cells(a.map((y,j)=>({v:y,cls:j===i?'cur':j<i?'win':'dim'}))),vars:`running = ${s}   look for ${s}-${T} = ${s-T}\nseen = ${JSON.stringify(seen)}   total = ${tot}`,say:add?`Running total ${s-T} appeared ${add} time${add>1?'s':''} before, so ${add} stretch${add>1?'es':''} ending here sum to ${T}.`:`No earlier running total of ${s-T}. Record ${s}.`});});
   return S;}
},
{
 id:'days_until_cheaper', n:8, title:'Price drop alert', pattern:'Monotonic stack', diff:'Medium', like:{n:739, title:'Daily Temperatures', slug:'daily-temperatures'},
 why:`"For each item, find the next bigger / smaller one" is a stack problem. Two loops is O(n²). A stack does it in O(n).`,
 idea:`<p>Keep a stack of days that are <b>still waiting</b> for a cheaper price. When a new price arrives, it answers everyone on the stack who is more expensive: pop them and write down the distance.</p>
 <p>Whatever's left on the stack at the end never got a cheaper day, so their answer stays 0. Each day is pushed once and popped at most once: O(n).</p>`,
 statement:`<p><code>prices[i]</code> is a product's price on day <code>i</code>. For each day, return how many days you'd wait until the price is <b>strictly lower</b>. If it never drops, use <code>0</code>.</p>
<pre>days_until_cheaper([5, 7, 4, 6, 3])
→ [2, 1, 2, 1, 0]

days_until_cheaper([1, 2, 3])
→ [0, 0, 0]</pre>
<p><b>Constraints:</b> 1 ≤ len(prices) ≤ 10<sup>5</sup>, 1 ≤ prices[i] ≤ 10<sup>9</sup>.</p>`,
 stub:`def days_until_cheaper(prices):\n    # your code here\n    pass\n`,
 quiz:{q:`What do we store on the stack: prices or day indexes?`,opts:['Prices','Day indexes','Both work the same'],ans:1,
   why:`Indexes. You need the index to compute the distance (i - j) and to write the answer in the right place. You can always get the price with prices[j].`},
 hints:[`<code>res = [0] * len(prices)</code>, <code>stack = []</code>.`,
   `For each i: <code>while stack and prices[stack[-1]] &gt; prices[i]:</code> pop j, set <code>res[j] = i - j</code>.`,`Then <code>stack.append(i)</code>.`],
 samples:[`([5, 7, 4, 6, 3],)`,`([1, 2, 3],)`],
 gen:`def gen(r):
    t=[]
    for _ in range(7):
        t.append(([r.randint(1,10) for _ in range(r.randint(1,30))],))
    t.append(([4,4,4],))
    t.append(([9,8,7,6],))
    t.append(([r.randint(1,10**9) for _ in range(100000)],))
    t.append((list(range(100000,0,-1)),))
    return t`,
 trace(){ const p=[5,7,4,6,3]; const res=Array(p.length).fill(0),st=[]; const S=[];
   S.push({html:cells(p.map(x=>({v:x}))),vars:'stack = []   res = '+JSON.stringify(res),say:`The stack holds days still waiting for a cheaper price.`});
   p.forEach((x,i)=>{const popped=[];while(st.length&&p[st[st.length-1]]>x){const j=st.pop();res[j]=i-j;popped.push(j);}st.push(i);
     S.push({html:cells(p.map((y,j)=>({v:y,cls:j===i?'cur':popped.includes(j)?'hit':st.includes(j)?'win':'dim',sub:'d'+j}))),vars:`stack (days) = [${st}]\nres = ${JSON.stringify(res)}`,say:popped.length?`Price ${x} is cheaper than day ${popped.join(', ')}. Pop and answer: ${popped.map(j=>i-j).join(', ')} day(s).`:`Nobody on the stack is more expensive than ${x}. Day ${i} joins the waiting stack.`});});
   S.push({html:cells(p.map((y,j)=>({v:res[j],sub:'d'+j,cls:'hit'}))),vars:'answer = '+JSON.stringify(res),say:`Days left on the stack never got a cheaper price, so they stay 0.`});return S;}
},
{
 id:'min_server_speed', n:9, title:'Server speed', pattern:'Binary search on the answer', diff:'Medium', like:{n:875, title:'Koko Eating Bananas', slug:'koko-eating-bananas'},
 why:`This shows up a lot at Amazon (ship packages in D days, Koko bananas). The trick isn't obvious until you've seen it once: you binary-search the <b>answer</b>, not the array.`,
 idea:`<p>Ask: "if the speed were s, could we finish in time?" That check is easy, O(n). And it has a nice shape: if speed s works, every faster speed works too. So the answers look like <code>no no no no YES YES YES</code>.</p>
 <p>Binary search finds the first YES in about 30 checks, even if speeds go up to 10<sup>9</sup>. Total: O(n log max).</p>`,
 statement:`<p>A server processes jobs one at a time. With speed <code>s</code>, a job of size <code>x</code> takes <code>ceil(x / s)</code> hours. Return the <b>minimum integer speed</b> that finishes all jobs within <code>hours</code> hours.</p>
<pre>min_server_speed([3, 6, 7, 11], 8)
→ 4

min_server_speed([30, 11, 23, 4, 20], 5)
→ 30</pre>
<p><b>Constraints:</b> 1 ≤ len(jobs) ≤ 10<sup>5</sup> ≤ … , len(jobs) ≤ hours ≤ 10<sup>9</sup>, 1 ≤ jobs[i] ≤ 10<sup>9</sup>.</p>`,
 stub:`def min_server_speed(jobs, hours):\n    # your code here\n    pass\n`,
 quiz:{q:`Why is the highest speed we ever need equal to max(jobs)?`,opts:[`Because at that speed every job takes exactly 1 hour, and hours ≥ number of jobs`,`Because it's a guess`,`Because the average job is smaller`],ans:0,
   why:`At speed max(jobs) each job takes 1 hour, and we're told hours ≥ len(jobs). So max(jobs) always works: a safe upper bound.`},
 hints:[`Write <code>def can(s): return sum((x + s - 1) // s for x in jobs) &lt;= hours</code>. That's ceil without floats.`,
   `<code>lo, hi = 1, max(jobs)</code>. While <code>lo &lt; hi</code>: <code>mid = (lo + hi) // 2</code>.`,`If <code>can(mid)</code>: <code>hi = mid</code> (it might be the answer). Else <code>lo = mid + 1</code>. Return lo.`],
 samples:[`([3, 6, 7, 11], 8)`,`([30, 11, 23, 4, 20], 5)`],
 gen:`def gen(r):
    t=[]
    for _ in range(7):
        n=r.randint(1,20); t.append(([r.randint(1,40) for _ in range(n)], r.randint(n,n+30)))
    t.append(([1],1))
    t.append(([10**9],1))
    n=100000; t.append(([r.randint(1,10**9) for _ in range(n)], n*3))
    return t`,
 trace(){ const jobs=[3,6,7,11],H=8; let lo=1,hi=11; const need=s=>jobs.reduce((a,x)=>a+Math.ceil(x/s),0); const S=[]; const nums=[...Array(11)].map((_,i)=>i+1);
   const show=(mid,msg)=>S.push({html:cells(nums.map(n=>({v:n,cls:n===mid?'cur':(n>=lo&&n<=hi)?'win':'dim'}))),vars:`lo = ${lo}   hi = ${hi}${mid?`   mid = ${mid}   hours needed = ${need(mid)}`:''}`,say:msg});
   show(0,`Possible speeds are 1..11. Blue = still possible.`);
   while(lo<hi){const mid=Math.floor((lo+hi)/2);const ok=need(mid)<=H; show(mid,ok?`Speed ${mid} needs ${need(mid)} h ≤ 8. Works! Maybe something slower works too: hi = ${mid}.`:`Speed ${mid} needs ${need(mid)} h > 8. Too slow: lo = ${mid+1}.`); if(ok)hi=mid;else lo=mid+1;}
   show(lo,`lo == hi == ${lo}. That's the slowest speed that works.`);return S;}
},
{
 id:'farthest_from_warehouse', n:10, title:'Farthest customer', pattern:'Multi-source BFS on a grid', diff:'Medium', like:{n:1162, title:'As Far from Land as Possible', slug:'as-far-from-land-as-possible'},
 why:`Grids show up in Amazon OAs all the time (robots, warehouses, rotting oranges). BFS gives shortest distances when every step costs the same.`,
 idea:`<p>Put <b>all warehouses</b> in the queue at the start, at distance 0. BFS spreads out from all of them at once, like ripples from several stones. The first time a ripple reaches a cell, that's its shortest distance to <i>any</i> warehouse.</p>
 <p>Use <code>collections.deque</code> for the queue (<code>popleft</code> is O(1); <code>list.pop(0)</code> is O(n) and can time out).</p>`,
 statement:`<p>The city is a grid of strings: <code>'W'</code> is a warehouse, <code>'.'</code> is a customer street, <code>'#'</code> is blocked. Robots move up/down/left/right, one cell per minute, and can't enter <code>'#'</code>. Return the largest distance from any <code>'.'</code> cell to its nearest warehouse. If some <code>'.'</code> cell can't be reached, return <code>-1</code>. If there are no <code>'.'</code> cells, return <code>0</code>.</p>
<pre>farthest_from_warehouse(["W..",
                         ".#.",
                         "..."])
→ 4

farthest_from_warehouse(["W#.",
                         "##."])
→ -1</pre>
<p><b>Constraints:</b> 1 ≤ rows, cols ≤ 300.</p>`,
 stub:`from collections import deque\n\ndef farthest_from_warehouse(grid):\n    # your code here\n    pass\n`,
 quiz:{q:`Why start BFS from all warehouses together, instead of running BFS once per warehouse?`,opts:[`It gives the same answer, much faster`,`It's required by Python`,`It gives a different answer`],ans:0,
   why:`One BFS from every warehouse at once reaches each cell first from its nearest warehouse. Running one BFS per warehouse would repeat the work many times over.`},
 hints:[`Make <code>dist</code> as a 2D list of -1. Put every 'W' in the deque with dist 0.`,
   `Pop a cell, try the 4 neighbours. If inside the grid, is '.', and dist is -1: set dist = current + 1 and append it.`,`At the end, scan every '.': if any dist is -1 return -1, else return the max (or 0 if none).`],
 samples:[`(["W..", ".#.", "..."],)`,`(["W#.", "##."],)`],
 gen:`def gen(r):
    t=[]
    for _ in range(7):
        R=r.randint(1,8); C=r.randint(1,8)
        g=["".join(r.choice("..W#") for _ in range(C)) for _ in range(R)]
        t.append((g,))
    t.append((["W"],))
    t.append(([".."],))
    g=["".join("W" if r.random()<0.0003 else ("#" if r.random()<0.15 else ".") for _ in range(300)) for _ in range(300)]
    g[0]="W"+g[0][1:]
    t.append((g,))
    t.append((["W"+"."*299]+["."*300 for _ in range(299)],))
    return t`,
 trace(){ const g=["W..",".#.","..."]; const R=3,C=3; const d=g.map(r=>[...r].map(c=>c==='W'?0:-1)); const S=[]; let q=[[0,0]];
   const show=(msg,front)=>S.push({html:grid(g.map((row,r)=>[...row].map((c,cc)=>({v:c==='#'?'#':c==='W'?'W':d[r][cc]>=0?d[r][cc]:'·',cls:c==='#'?'wall':c==='W'?'wh':front.some(f=>f[0]===r&&f[1]===cc)?'cur':d[r][cc]>=0?'hit':''})))),vars:'queue = '+JSON.stringify(q),say:msg});
   show(`All warehouses go in the queue at distance 0.`,[]);
   while(q.length){const nq=[];for(const [r,c] of q)for(const [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]]){const nr=r+dr,nc=c+dc;if(nr>=0&&nr<R&&nc>=0&&nc<C&&g[nr][nc]==='.'&&d[nr][nc]===-1){d[nr][nc]=d[r][c]+1;nq.push([nr,nc]);}}
     q=nq; if(nq.length)show(`Ripple ${d[nq[0][0]][nq[0][1]]}: these cells are reached for the first time, so this is their shortest distance.`,nq);}
   show(`Queue empty. Every '.' got a distance; the biggest is 4.`,[]);return S;}
}
];

/* ---------------- LeetCode list ---------------- */
export const LC: any[] = [
 ['Two Sum','two-sum','Hash map','E',1],['Valid Anagram','valid-anagram','Hash map','E',1],['Group Anagrams','group-anagrams','Hash map','M',1],
 ['Top K Frequent Elements','top-k-frequent-elements','Heap / Counter','M',1],['Merge Intervals','merge-intervals','Sort + sweep','M',2],
 ['Maximum Units on a Truck','maximum-units-on-a-truck','Greedy','E',2],['Reorder Data in Log Files','reorder-data-in-log-files','Custom sort','M',2],
 ['Meeting Rooms II','meeting-rooms-ii','Sort + heap','M',2],['Longest Substring Without Repeating Characters','longest-substring-without-repeating-characters','Sliding window','M',3],
 ['Minimum Size Subarray Sum','minimum-size-subarray-sum','Sliding window','M',3],['Max Consecutive Ones III','max-consecutive-ones-iii','Sliding window','M',3],
 ['Subarray Sum Equals K','subarray-sum-equals-k','Prefix sums','M',3],['Product of Array Except Self','product-of-array-except-self','Prefix / suffix','M',3],
 ['Daily Temperatures','daily-temperatures','Monotonic stack','M',4],['Valid Parentheses','valid-parentheses','Stack','E',4],
 ['Koko Eating Bananas','koko-eating-bananas','Binary search answer','M',4],['Capacity To Ship Packages Within D Days','capacity-to-ship-packages-within-d-days','Binary search answer','M',4],
 ['Search in Rotated Sorted Array','search-in-rotated-sorted-array','Binary search','M',4],['Number of Islands','number-of-islands','BFS / DFS','M',5],
 ['Rotting Oranges','rotting-oranges','Multi-source BFS','M',5],['Course Schedule','course-schedule','Topological sort','M',5],
 ['K Closest Points to Origin','k-closest-points-to-origin','Heap','M',5],['Kth Largest Element in an Array','kth-largest-element-in-an-array','Heap','M',5],
 ['LRU Cache','lru-cache','Design','M',6],['Partition Labels','partition-labels','Greedy','M',6],['Reorganize String','reorganize-string','Heap + greedy','M',6],
 ['Word Break','word-break','Dynamic programming','M',6],['Coin Change','coin-change','Dynamic programming','M',6],['Trapping Rain Water','trapping-rain-water','Two pointers','H',6],
 ['Minimum Window Substring','minimum-window-substring','Sliding window','H',6]
];
export const DAYS: any={1:'Day 1',2:'Day 2',3:'Day 2',4:'Day 3',5:'Day 4',6:'Day 4'};
export const DRILLS: any[] = [
 {id:'total',title:'Add them up',skill:'for loop, accumulator',
  statement:`<p>Return the sum of <code>nums</code> <b>without</b> using <code>sum()</code>.</p><pre>total([4, 1, 5]) → 10
total([]) → 0</pre>`,
  stub:`def total(nums):\n    pass\n`, peek:`result = 0\nfor x in nums:\n    result += x\nreturn result`,
  ref:`def total(nums):\n    t = 0\n    for x in nums:\n        t += x\n    return t\n`,
  samples:[`([4, 1, 5],)`,`([],)`], gen:`def gen(r):\n    return [([r.randint(-50,50) for _ in range(r.randint(0,20))],) for _ in range(6)]`},
 {id:'first_negative',title:'First negative',skill:'enumerate, early return',
  statement:`<p>Return the <b>index</b> of the first negative number, or <code>-1</code> if there isn't one.</p><pre>first_negative([3, 0, -2, -7]) → 2
first_negative([1, 2]) → -1</pre>`,
  stub:`def first_negative(nums):\n    pass\n`, peek:`for i, x in enumerate(nums):\n    if x < 0:\n        return i\nreturn -1`,
  ref:`def first_negative(nums):\n    for i, x in enumerate(nums):\n        if x < 0:\n            return i\n    return -1\n`,
  samples:[`([3, 0, -2, -7],)`,`([1, 2],)`], gen:`def gen(r):\n    return [([r.randint(-5,20) for _ in range(r.randint(0,15))],) for _ in range(6)]`},
 {id:'letter_counts',title:'Count letters',skill:'dict, .get()',
  statement:`<p>Return a dictionary mapping each character of <code>s</code> to how many times it appears. Do it with a plain dict (no Counter) to practise the syntax.</p><pre>letter_counts("banana") → {"b": 1, "a": 3, "n": 2}</pre>`,
  stub:`def letter_counts(s):\n    pass\n`, peek:`counts = {}\nfor ch in s:\n    counts[ch] = counts.get(ch, 0) + 1\nreturn counts`,
  ref:`def letter_counts(s):\n    d = {}\n    for ch in s:\n        d[ch] = d.get(ch, 0) + 1\n    return d\n`,
  samples:[`("banana",)`,`("",)`], gen:`def gen(r):\n    return [("".join(r.choice("abcde") for _ in range(r.randint(0,20))),) for _ in range(6)]`},
 {id:'even_squares',title:'Squares of evens',skill:'list comprehension',
  statement:`<p>Return a list of the squares of the even numbers, in the same order. Try a one-line list comprehension.</p><pre>even_squares([1, 2, 3, 4]) → [4, 16]</pre>`,
  stub:`def even_squares(nums):\n    pass\n`, peek:`return [x * x for x in nums if x % 2 == 0]`,
  ref:`def even_squares(nums):\n    return [x * x for x in nums if x % 2 == 0]\n`,
  samples:[`([1, 2, 3, 4],)`,`([],)`], gen:`def gen(r):\n    return [([r.randint(-9,9) for _ in range(r.randint(0,12))],) for _ in range(6)]`},
 {id:'sort_words',title:'Sort by two rules',skill:'sorted with key, tuples',
  statement:`<p>Sort words by length (short first). Words with the same length go alphabetically.</p><pre>sort_words(["pear", "fig", "apple", "kiwi"]) → ["fig", "kiwi", "pear", "apple"]</pre>`,
  stub:`def sort_words(words):\n    pass\n`, peek:`return sorted(words, key=lambda w: (len(w), w))`,
  ref:`def sort_words(words):\n    return sorted(words, key=lambda w: (len(w), w))\n`,
  samples:[`(["pear", "fig", "apple", "kiwi"],)`], gen:`def gen(r):\n    return [(["".join(r.choice("abc") for _ in range(r.randint(1,4))) for _ in range(r.randint(0,10))],) for _ in range(6)]`},
 {id:'reverse_words',title:'Reverse the words',skill:'split, join, slicing',
  statement:`<p>Return the words of the sentence in reverse order, separated by single spaces.</p><pre>reverse_words("ship it today") → "today it ship"
reverse_words("  hi   there ") → "there hi"</pre>`,
  stub:`def reverse_words(s):\n    pass\n`, peek:`words = s.split()      # split() with no argument also drops extra spaces\nreturn " ".join(words[::-1])`,
  ref:`def reverse_words(s):\n    return " ".join(s.split()[::-1])\n`,
  samples:[`("ship it today",)`,`("  hi   there ",)`], gen:`def gen(r):\n    return [(" ".join(r.choice(["a","bb","ccc","",""]) for _ in range(r.randint(0,8))),) for _ in range(6)]`},
 {id:'is_palindrome',title:'Palindrome',skill:'while loop, two pointers',
  statement:`<p>Return <code>True</code> if <code>s</code> reads the same forwards and backwards. Use two pointers with a <code>while</code> loop, not <code>s[::-1]</code>.</p><pre>is_palindrome("level") → True
is_palindrome("amazon") → False</pre>`,
  stub:`def is_palindrome(s):\n    pass\n`, peek:`i, j = 0, len(s) - 1\nwhile i < j:\n    if s[i] != s[j]:\n        return False\n    i += 1\n    j -= 1\nreturn True`,
  ref:`def is_palindrome(s):\n    return s == s[::-1]\n`,
  samples:[`("level",)`,`("amazon",)`], gen:`def gen(r):\n    t=[]\n    for _ in range(6):\n        h="".join(r.choice("ab") for _ in range(r.randint(0,5)))\n        t.append((h+h[::-1] if r.random()<.5 else h+"ba",))\n    return t`},
 {id:'min_max',title:'Min and max in one pass',skill:'tuples, multiple returns',
  statement:`<p>Return a tuple <code>(smallest, largest)</code> in <b>one</b> loop, without <code>min()</code> or <code>max()</code>. The list has at least one number.</p><pre>min_max([4, -1, 9, 3]) → (-1, 9)</pre>`,
  stub:`def min_max(nums):\n    pass\n`, peek:`lo = hi = nums[0]\nfor x in nums:\n    if x < lo: lo = x\n    if x > hi: hi = x\nreturn lo, hi`,
  ref:`def min_max(nums):\n    return (min(nums), max(nums))\n`,
  samples:[`([4, -1, 9, 3],)`,`([7],)`], gen:`def gen(r):\n    return [([r.randint(-99,99) for _ in range(r.randint(1,15))],) for _ in range(6)]`},
 {id:'has_duplicates',title:'Any duplicates?',skill:'set',
  statement:`<p>Return <code>True</code> if any value appears twice. Make it O(n) with a set.</p><pre>has_duplicates([1, 2, 3, 1]) → True
has_duplicates([1, 2, 3]) → False</pre>`,
  stub:`def has_duplicates(nums):\n    pass\n`, peek:`seen = set()\nfor x in nums:\n    if x in seen:\n        return True\n    seen.add(x)\nreturn False`,
  ref:`def has_duplicates(nums):\n    return len(set(nums)) != len(nums)\n`,
  samples:[`([1, 2, 3, 1],)`,`([1, 2, 3],)`], gen:`def gen(r):\n    t=[([r.randint(0,30) for _ in range(r.randint(0,10))],) for _ in range(5)]\n    t.append((list(range(100000)),))\n    return t`},
 {id:'k_smallest',title:'k smallest',skill:'heapq',
  statement:`<p>Return the <code>k</code> smallest numbers, sorted small to large. Use <code>heapq</code>.</p><pre>k_smallest([5, 1, 9, 3, 7], 2) → [1, 3]</pre>`,
  stub:`import heapq\n\ndef k_smallest(nums, k):\n    pass\n`, peek:`import heapq\nreturn heapq.nsmallest(k, nums)   # already sorted\n# or: heapq.heapify(nums), then heapq.heappop(nums) k times`,
  ref:`def k_smallest(nums, k):\n    return sorted(nums)[:k]\n`,
  samples:[`([5, 1, 9, 3, 7], 2)`], gen:`def gen(r):\n    t=[]\n    for _ in range(6):\n        a=[r.randint(-50,50) for _ in range(r.randint(1,15))]\n        t.append((a, r.randint(1,len(a))))\n    return t`},
];
DRILLS.forEach((d,i)=>{d.n=i+1;});

export const CX: any={
 top_products:{brute:'For each product, count it with views.count(): O(n²)',best:'O(n + u log u) time, O(u) space (u = different products)',say:'One pass to count, then sorting only the distinct products.'},
 count_shipment_pairs:{brute:'Check every pair: O(n²), about 5·10⁹ checks at n = 10⁵',best:'O(n) time, O(m) space',say:'Each weight is looked up and recorded once in a dictionary of remainders.'},
 merge_delivery_windows:{brute:'Keep merging any two overlapping windows until nothing changes: O(n²) or worse',best:'O(n log n) time, O(n) space',say:'Sorting dominates; the merge walk after it is one pass.'},
 max_units:{brute:'Try every way to fill the truck: exponential',best:'O(b log b) time, O(b) space (b = box types)',say:'Sort by units once, then one greedy pass that stops when the truck is full.'},
 min_spread:{brute:'Try every group of k servers: C(n, k), hopeless',best:'O(n log n) time, O(n) space',say:'After sorting, the best group is k neighbours, so one window pass.'},
 longest_restock:{brute:'Check every start and end: O(n²)',best:'O(n) time, O(1) space',say:'Left and right each move forward at most n times in total.'},
 count_balanced_windows:{brute:'Sum every subarray: O(n²)',best:'O(n) time, O(n) space',say:'One pass with a running total and a dictionary of earlier running totals.'},
 days_until_cheaper:{brute:'For each day, scan forward: O(n²)',best:'O(n) time, O(n) space',say:'Every day is pushed once and popped at most once.'},
 min_server_speed:{brute:'Try every speed from 1 up: O(n · max)',best:'O(n log max) time, O(1) space',say:'About 30 binary-search steps, each one an O(n) check.'},
 farthest_from_warehouse:{brute:'BFS from every warehouse separately: O(W · R · C)',best:'O(R · C) time, O(R · C) space',say:'Every cell enters the queue at most once.'}
};

export const LPS: any[]=[
 ['Customer Obsession','Start with the customer and work backwards.','Tell me about a time you went out of your way for a user or customer.'],
 ['Ownership','Act on behalf of the whole company; never say "not my job".','Tell me about a time you took on something outside your responsibilities.'],
 ['Invent and Simplify','Look for new ideas and make things simpler.','Tell me about a time you found a simpler way to do something.'],
 ['Are Right, A Lot','Good judgment; seek different views.','Tell me about a time you made a decision with incomplete information.'],
 ['Learn and Be Curious','Always learning, curious about new things.','Tell me about something you taught yourself recently, and how.'],
 ['Hire and Develop the Best','Raise the bar; help others grow.','Tell me about a time you helped someone else improve.'],
 ['Insist on the Highest Standards','High bar, fix problems so they stay fixed.','Tell me about a time you weren\'t satisfied with "good enough".'],
 ['Think Big','Bold direction that inspires results.','Tell me about a time you proposed something bigger than what was asked.'],
 ['Bias for Action','Speed matters; many decisions are reversible.','Tell me about a time you acted quickly without all the data.'],
 ['Frugality','Do more with less.','Tell me about a time you got something done with limited resources.'],
 ['Earn Trust','Listen, speak candidly, admit mistakes.','Tell me about a mistake you made and how you handled it.'],
 ['Dive Deep','Stay close to details; audit often.','Tell me about a hard bug you tracked down to its root cause.'],
 ['Have Backbone; Disagree and Commit','Challenge respectfully, then commit fully.','Tell me about a time you disagreed with someone on a technical decision.'],
 ['Deliver Results','Deliver on time with quality despite setbacks.','Tell me about a time you delivered something under a tight deadline.'],
 ['Strive to be Earth\'s Best Employer','Create a safe, growing environment for people.','Tell me how you make a team a better place to work.'],
 ['Success and Scale Bring Broad Responsibility','Think about the wider impact of your work.','Tell me about a time you considered the wider impact of something you built.']
];
