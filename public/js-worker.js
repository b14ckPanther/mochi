/* JavaScript runner: the learner's function against the same cases Python graded with.
   It runs in a worker, so an endless loop is stopped by ending the worker. */
function norm(v) {
  if (v === undefined) return null;
  if (v instanceof Map) { const o = {}; for (const [k, x] of v) o[String(k)] = norm(x); return o; }
  if (v instanceof Set) return [...v].map(norm).sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
  if (Array.isArray(v)) return v.map(norm);
  if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = norm(v[k]); return o; }
  if (typeof v === 'number' && Object.is(v, -0)) return 0;
  return v;
}
/** a stable form for comparing: object keys sorted, so key order never matters */
function stable(v) {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
  return JSON.stringify(v);
}
const show = (v) => { try { const s = JSON.stringify(v); return s === undefined ? String(v) : s; } catch { return String(v); } };

onmessage = (e) => {
  const { code, fname, cases } = e.data;
  let fn;
  try {
    fn = new Function(code + `\n;return typeof ${fname} === 'function' ? ${fname} : undefined;`)();
  } catch (err) {
    postMessage({ result: { error: String(err && err.message ? err.name + ': ' + err.message : err) } });
    return;
  }
  if (typeof fn !== 'function') {
    postMessage({ result: { error: `I can't find a function called ${fname}(). Keep the name exactly as given.` } });
    return;
  }
  const out = cases.map((c, i) => {
    const args = structuredClone(c.args);
    const t0 = performance.now();
    let got = null, err = null;
    try { got = norm(fn(...args)); } catch (x) { err = x && x.stack ? String(x.stack).split('\n').slice(0, 3).join('\n') : String(x); }
    const ms = Math.round((performance.now() - t0) * 10) / 10;
    return { i, sample: c.sample, ok: err === null && stable(got) === stable(c.exp), ms, err, input: c.input, exp: show(c.exp), got: err ? '' : show(got).slice(0, 300), big: c.big };
  });
  postMessage({ result: out });
};
