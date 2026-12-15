import Anthropic from '@anthropic-ai/sdk';
import { TUTOR_SYSTEM } from '@/lib/prompt';
import { AGENT_ADDENDUM } from '@/lib/agent-prompt';
import { charge, secret, spend, who } from '@/lib/limits';
import { makeTurnPass, modelFor, readTurnPass, TURN_CALLS } from '@/lib/quota';
import { ownKeyFrom, ownModel } from '@/lib/ownkey';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MOODS = ['happy', 'laugh', 'encourage', 'thinking', 'celebrate', 'nervous', 'sad'];

const TOOLS: Anthropic.Tool[] = [
  { name: 'say', description: 'Say something to the learner in the panel next to the editor. Short, warm, direct. Markdown allowed.',
    input_schema: { type: 'object', properties: { text: { type: 'string' }, mood: { type: 'string', enum: MOODS, description: "Mochi's face while saying it." } }, required: ['text'] } },
  { name: 'point', description: 'Highlight lines in the learner\'s editor with a short inline note shown at the end of the last line. Replaces earlier highlights.',
    input_schema: { type: 'object', properties: { lines: { type: 'array', items: { type: 'integer' } }, note: { type: 'string', description: 'Under 60 characters.' } }, required: ['lines', 'note'] } },
  { name: 'draw', description: "Draw a tiny diagram in the panel next to the editor. Use it rarely: most sessions need none, and never more than once per turn. Only when the idea is truly spatial and words are not enough: a tree or recursion tree, a grid or graph BFS, two pointers or a window moving over an array. Never for a list of values, a sort, counting, a recap, or anything you can point at in the code. Write Mermaid (flowchart TD or LR). Keep it tiny: 3 to 6 nodes, one to three words per label, no subgraphs unless they are BFS layers, no styling or classDef. For arrays use a flowchart LR chain like i0[\"0: 3\"] --> i1[\"1: 0\"]. Quote labels with brackets or symbols. After all tests pass, never draw.",
    input_schema: { type: 'object', properties: { mermaid: { type: 'string', description: 'Mermaid diagram source.' }, title: { type: 'string', description: 'Short caption, under 50 characters.' } }, required: ['mermaid', 'title'] } },
  { name: 'clear_marks', description: 'Remove highlights from the editor.', input_schema: { type: 'object', properties: {} } },
  { name: 'write', description: "Type new lines into the learner's code, visibly, inserted before line `before_line` (use the line count + 1 to append at the end). Include correct indentation. Returns the updated code.",
    input_schema: { type: 'object', properties: { before_line: { type: 'integer' }, code: { type: 'string' } }, required: ['before_line', 'code'] } },
  { name: 'replace_lines', description: 'Replace lines start..end (inclusive) with new code, typed visibly. Returns the updated code.',
    input_schema: { type: 'object', properties: { start_line: { type: 'integer' }, end_line: { type: 'integer' }, code: { type: 'string' } }, required: ['start_line', 'end_line', 'code'] } },
  { name: 'delete_lines', description: 'Delete lines start..end (inclusive). Returns the updated code.',
    input_schema: { type: 'object', properties: { start_line: { type: 'integer' }, end_line: { type: 'integer' } }, required: ['start_line', 'end_line'] } },
  { name: 'run_tests', description: "Run the learner's current code against the tests. samples_only=true runs the visible samples; false runs the full hidden suite including a large input. Returns a summary.",
    input_schema: { type: 'object', properties: { samples_only: { type: 'boolean' } }, required: ['samples_only'] } },
  { name: 'your_turn', description: 'Hand control to the learner and wait. Shows the task prominently with buttons for them to respond. Ends your turn.',
    input_schema: { type: 'object', properties: { task: { type: 'string', description: 'What they should do now, concrete and small.' }, minutes: { type: 'integer', description: 'Suggested time box, optional.' } }, required: ['task'] } },
  { name: 'stay_quiet', description: 'Say nothing this time (use for observations that need no reaction). Ends your turn.', input_schema: { type: 'object', properties: {} } },
];

export async function POST(req: Request) {
  // their own key: billed to them, so no daily limit, no turn pass and any model
  const own = ownKeyFrom(req.headers);
  if (!own && !process.env.ANTHROPIC_API_KEY) return Response.json({ error: 'NO_KEY' }, { status: 401 });
  const body = (await req.json()) as { messages: Anthropic.MessageParam[]; model?: string; pass?: string };
  if (own) return answer(new Anthropic({ apiKey: own }), ownModel(body.model), body.messages, async () => {}, undefined);
  const w = await who();
  const model = modelFor(w.plan, body.model);
  // a follow-up call inside a turn shows the pass the first call got, and spends no message;
  // each pass covers at most TURN_CALLS calls
  const passId = readTurnPass(body.pass, w.key, secret());
  if (passId && !(await spend('t:' + passId, TURN_CALLS))) return Response.json({ error: 'ERR_OTHER: this turn ran too long' }, { status: 429 });
  const paid = await charge(w, !passId);
  if (!paid.ok) return Response.json(paid.body, { status: paid.status });
  const pass = passId ? body.pass : makeTurnPass(w.key, secret()).pass;
  return answer(new Anthropic(), model, body.messages, paid.refund, pass);
}

async function answer(client: Anthropic, model: string, messages: Anthropic.MessageParam[], refund: () => Promise<void>, pass: string | undefined) {
  try {
    const stream = client.messages.stream({
      model, max_tokens: 6000, thinking: { type: 'adaptive' },
      system: [{ type: 'text', text: TUTOR_SYSTEM + '\n' + AGENT_ADDENDUM, cache_control: { type: 'ephemeral' } }],
      tools: TOOLS, messages,
    });
    const fin = await stream.finalMessage();
    return Response.json({ content: fin.content, stop_reason: fin.stop_reason, pass });
  } catch (e: unknown) {
    await refund();
    const status = (e as { status?: number }).status ?? 500;
    return Response.json({ error: status === 401 ? 'ERR_KEY' : status === 429 ? 'ERR_RATE' : status === 529 || status === 503 ? 'ERR_BUSY' : 'ERR_OTHER: ' + String((e as Error).message || e) }, { status });
  }
}
