/*
 * The languages a learner can answer in. Every problem is defined once, in Python: its tests and
 * the right answers come from the Python reference solution. Another language only needs a starting
 * stub and a runner, and is graded against exactly the same cases.
 */
export type Lang = 'python' | 'javascript';
export const LANGS: { id: Lang; label: string; monaco: string; fence: string }[] = [
  { id: 'python', label: 'Python 3', monaco: 'python', fence: 'python' },
  { id: 'javascript', label: 'JavaScript', monaco: 'javascript', fence: 'javascript' },
];
/** shown in the picker, greyed out, until they can be graded */
export const SOON = ['Java', 'C++'];
export const langInfo = (l: Lang) => LANGS.find((x) => x.id === l) ?? LANGS[0];

/** count_shipment_pairs → countShipmentPairs, the way JavaScript names functions */
export function jsName(snake: string): string {
  return snake.replace(/_+([a-z0-9])/g, (_, c: string) => c.toUpperCase());
}

/** the Python stub's signature, as a JavaScript function to fill in */
export function jsStub(pyStub: string): string {
  const m = pyStub.match(/def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)/);
  if (!m) return 'function solve() {\n  \n}\n';
  const params = m[2].split(',').map((p) => p.split(/[:=]/)[0].trim()).filter(Boolean).map(jsName);
  return `function ${jsName(m[1])}(${params.join(', ')}) {\n  \n}\n`;
}

/** the function name the grader calls, in the learner's language */
export const fnName = (id: string, lang: Lang) => (lang === 'javascript' ? jsName(id) : id);
