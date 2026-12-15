'use client';
import { useState } from 'react';
import { checkKey, keyTail, saveKey, useOwnKey } from '@/lib/ownkey-client';
import { looksLikeKey } from '@/lib/ownkey';
import { refreshAllowance } from '@/lib/teacher';
import { setState, useAppState } from '@/lib/store';
import { H1, Kicker } from '../ui';

const WHY: Record<string, string> = {
  SHAPE: 'That doesn’t look like a Claude key. It starts with sk-ant- and is about a hundred characters long.',
  REJECTED: 'Anthropic didn’t accept that key. It may be mistyped, or it was deleted in the Console.',
  NO_ACCESS: 'That key works, but its account can’t use the models yet. Check billing in the Console.',
  RATE: 'Anthropic is limiting this key right now. Wait a minute and try again.',
  UNREACHABLE: 'Couldn’t reach Anthropic to check the key. Check your connection and try again.',
};
const MODELS: [string, string, string][] = [
  ['claude-opus-5-5', 'Opus 5.5', 'The best teacher. Around 10 to 30 cents for a full guided session.'],
  ['claude-sonnet-5-5', 'Sonnet 5.5', 'Nearly as good, at about a third of the cost.'],
  ['claude-haiku-5-5', 'Haiku 5.5', 'Fast and cheapest. What the free plans use.'],
];

/** Use your own Claude key: unlimited Mochi, any model, billed by Anthropic to you. */
export function OwnKey() {
  const key = useOwnKey();
  const s = useAppState();
  const [draft, setDraft] = useState('');
  const [state, setSt] = useState<{ busy: boolean; error: string | null }>({ busy: false, error: null });

  const add = async () => {
    const k = draft.trim();
    if (!looksLikeKey(k)) { setSt({ busy: false, error: WHY.SHAPE }); return; }
    setSt({ busy: true, error: null });
    const r = await checkKey(k);
    if (!r.ok) { setSt({ busy: false, error: WHY[r.error || 'UNREACHABLE'] || WHY.UNREACHABLE }); return; }
    saveKey(k);
    setDraft('');
    setSt({ busy: false, error: null });
    void refreshAllowance();
  };
  const remove = () => { saveKey(null); void refreshAllowance(); };

  return (
    <div className="max-w-[680px] pb-32">
      <Kicker>Unlimited Mochi</Kicker>
      <H1>Your Claude key</H1>
      <p className="t-lead">Bring a Claude API key and Mochi has no daily limit, and you pick the model. Anthropic bills you directly, by use. A typical practice session costs a few cents.</p>

      {key ? (
        <section className="sheet-lit mt-10 rounded-[22px] px-6 py-5">
          <p className="flex items-center gap-2.5 text-[15px] text-text"><span className="h-2 w-2 rounded-full bg-[#9fd4a4]" aria-hidden="true" />Mochi is using your key <span className="t-num text-mute">{keyTail(key)}</span></p>
          <p className="mt-2 text-[14px] leading-relaxed text-soft">No daily limit while it’s here. It stays in this browser only.</p>
          <div className="mt-6">
            <p className="text-[13px] text-mute">Model</p>
            <div className="mt-2 grid gap-2" role="radiogroup" aria-label="Model">
              {MODELS.map(([id, name, note]) => (
                <button key={id} role="radio" aria-checked={s.model === id} onClick={() => setState((x) => { x.model = id; })}
                  className={`flex items-baseline gap-3 rounded-2xl border px-4 py-3 text-left transition cursor-pointer ${s.model === id ? 'border-accent/60 bg-accent/[0.06]' : 'border-line hover:border-soft/40'}`}>
                  <span className="w-24 shrink-0 text-[14.5px] text-text">{name}</span>
                  <span className="text-[13.5px] text-soft">{note}</span>
                </button>
              ))}
            </div>
          </div>
          <button onClick={remove} className="btn btn-xs mt-6">Remove the key</button>
        </section>
      ) : (
        <section className="mt-10">
          <label htmlFor="own-key" className="text-[14px] text-soft">Paste your key</label>
          <div className="mt-2 flex gap-2 max-sm:flex-col">
            <input id="own-key" type="password" autoComplete="off" spellCheck={false} value={draft}
              onChange={(e) => { setDraft(e.target.value); if (state.error) setSt({ busy: false, error: null }); }}
              onKeyDown={(e) => { if (e.key === 'Enter') void add(); }}
              placeholder="sk-ant-…" aria-invalid={!!state.error} aria-describedby={state.error ? 'own-key-error' : undefined}
              className="min-w-0 flex-1 rounded-full border border-line bg-white/[0.02] px-5 py-3 font-mono text-[14px] text-text outline-none transition placeholder:text-faint focus:border-accent max-lg:text-[16px]" />
            <button onClick={() => void add()} disabled={state.busy || !draft.trim()} className="btn btn-primary shrink-0 disabled:opacity-50">
              {state.busy ? 'Checking…' : 'Use this key'}
            </button>
          </div>
          {state.error ? <p id="own-key-error" role="alert" className="mt-3 text-[14px] text-hot">{state.error}</p> : null}
          <p className="mt-4 text-[14px] text-soft">
            No key yet? <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener noreferrer" className="text-text underline decoration-line underline-offset-4 hover:decoration-soft">Create one in the Claude Console</a>, add a little credit, and paste it here.
          </p>
        </section>
      )}

      <section className="mt-14 border-t border-line pt-8">
        <h2 className="font-display text-[20px] font-extrabold tracking-[-0.015em]">Where your key goes</h2>
        <ul className="mt-4 space-y-3 text-[14.5px] leading-relaxed text-soft">
          <li>It is saved in this browser only. It is not added to your Mochi account and doesn’t follow you to other devices.</li>
          <li>Each time Mochi answers, it travels with that request to Mochi’s server, which passes it to Anthropic for that one call. The server never stores or logs it.</li>
          <li>Remove it here at any time. To be sure, you can also delete it in the Claude Console, which stops it working everywhere.</li>
          <li>Set a spending limit in the Console if you want a hard cap on what Mochi can cost you.</li>
        </ul>
      </section>
    </div>
  );
}
