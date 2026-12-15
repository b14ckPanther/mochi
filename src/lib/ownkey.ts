import { ALL_MODELS } from './quota';

/*
 * A learner's own Claude key. It lives in their browser and comes with each request in a header.
 * The server uses it for that one call to Claude and never stores or logs it. Calls on it are
 * billed to them, so they skip Mochi's daily limits and can pick any model.
 */
export const KEY_HEADER = 'x-claude-key';

/** the shape of an Anthropic API key; anything else is ignored rather than sent on */
export function looksLikeKey(k: string | null | undefined): k is string {
  return typeof k === 'string' && /^sk-ant-[A-Za-z0-9_-]{20,200}$/.test(k.trim());
}

export function ownKeyFrom(headers: Headers): string | null {
  const k = headers.get(KEY_HEADER)?.trim();
  return looksLikeKey(k) ? k : null;
}

export function ownModel(asked: string | undefined): string {
  return asked && (ALL_MODELS as readonly string[]).includes(asked) ? asked : 'claude-opus-5-5';
}
