import Anthropic from '@anthropic-ai/sdk';
import { TUTOR_SYSTEM } from '@/lib/prompt';
import { charge, who } from '@/lib/limits';
import { modelFor } from '@/lib/quota';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';


type Msg = { role: 'user' | 'assistant'; content: string };

export async function GET() {
  return Response.json({ connected: Boolean(process.env.ANTHROPIC_API_KEY) });
}

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return new Response('NO_KEY', { status: 401 });
  }
  const body = (await req.json()) as { messages: Msg[]; model?: string };
  const w = await who();
  const model = modelFor(w.plan, body.model);
  const messages = (body.messages || [])
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-20);
  while (messages.length && messages[0].role !== 'user') messages.shift();
  if (!messages.length) return new Response('EMPTY', { status: 400 });
  // one ask, one message
  const paid = await charge(w, true);
  if (!paid.ok) return Response.json(paid.body, { status: paid.status });

  const client = new Anthropic();
  const enc = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const s = client.messages.stream({
          model,
          max_tokens: 8000,
          thinking: { type: 'adaptive' },
          system: [{ type: 'text', text: TUTOR_SYSTEM, cache_control: { type: 'ephemeral' } }],
          messages,
        });
        for await (const ev of s) {
          if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') {
            controller.enqueue(enc.encode(ev.delta.text));
          }
        }
        const fin = await s.finalMessage();
        if (fin.stop_reason === 'refusal') controller.enqueue(enc.encode("\n[mood:encourage] I can't help with that one. Let's get back to the problem."));
      } catch (e: unknown) {
        const status = (e as { status?: number }).status;
        const msg =
          status === 401 ? 'ERR_KEY' : status === 429 ? 'ERR_RATE' : status === 529 || status === 503 ? 'ERR_BUSY' : 'ERR_OTHER:' + String((e as Error).message || e);
        await paid.refund();
        controller.enqueue(enc.encode(`\u0000${msg}`));
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
}
