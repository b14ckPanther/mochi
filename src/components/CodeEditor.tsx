'use client';
import Editor, { type OnMount } from '@monaco-editor/react';
import { play } from '@/lib/sfx';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useIsPhone } from './phone';

type Monaco = Parameters<OnMount>[1];
type Ed = Parameters<OnMount>[0];

export type EditorHandle = {
  /** Teacher types `code` (appended) into a demo document, char by char. Resolves when done or cancelled. */
  typeDemo: (prefix: string, code: string, speed: number) => Promise<void>;
  stopDemo: () => void;
  showDemo: (text: string) => void;
  exitDemo: () => void;
  highlight: (line: number | null) => void;
  focus: () => void;
  /** Agent operations on the learner's own code. */
  getValue: () => string;
  agentInsert: (beforeLine: number, text: string, speed?: number) => Promise<void>;
  agentDelete: (start: number, end: number) => void;
  agentMark: (lines: number[], note: string) => void;
  agentClearMarks: () => void;
  /** Screen positions for Mochi to fly to. */
  caretPoint: () => { x: number; y: number } | null;
  agentPoint: () => { x: number; y: number } | null;
  linePoint: (line: number) => { x: number; y: number } | null;
  lastUserEditAt: () => number;
};

type Props = {
  value: string;
  /** Monaco's language id */
  language?: string;
  onChange: (v: string) => void;
  onExplain?: (selection: string) => void;
  height?: number | string;
  readOnly?: boolean;
};

let themed = false;
function defineTheme(m: Monaco) {
  if (themed) return; themed = true;
  m.editor.defineTheme('spark', {
    base: 'vs-dark', inherit: true,
    rules: [
      { token: 'comment', foreground: '6b6a64', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'e79b7f' },
      { token: 'string', foreground: 'c9c2a8' },
      { token: 'number', foreground: 'd9b38c' },
      { token: 'identifier', foreground: 'f2e9dd' },
      { token: 'type', foreground: 'd6d2c4' },
      { token: 'delimiter', foreground: '8b8a85' },
    ],
    colors: {
      'editor.background': '#080809', 'editor.foreground': '#f2e9dd', 'editorLineNumber.foreground': '#3d3935',
      'editorLineNumber.activeForeground': '#ffa45e', 'editor.lineHighlightBackground': '#12110f', 'editor.lineHighlightBorder': '#00000000',
      'editorCursor.foreground': '#ffa45e', 'editor.selectionBackground': '#d977573d', 'editor.inactiveSelectionBackground': '#d9775722',
      'editorIndentGuide.background1': '#1b1a18', 'editorIndentGuide.activeBackground1': '#2f2c29', 'editorWidget.background': '#151413',
      'editorWidget.border': '#262422', 'editorSuggestWidget.selectedBackground': '#262422', 'scrollbarSlider.background': '#2c2a2780',
    },
  });
}

const CodeEditor = forwardRef<EditorHandle, Props>(function CodeEditor({ value, onChange, onExplain, height = 380, readOnly, language = 'python' }, ref) {
  const ed = useRef<Ed | null>(null);
  const mon = useRef<Monaco | null>(null);
  const userModel = useRef<ReturnType<Monaco['editor']['createModel']> | null>(null);
  const demoModel = useRef<ReturnType<Monaco['editor']['createModel']> | null>(null);
  const decos = useRef<string[]>([]);
  const cancel = useRef(false);
  const agentDecos = useRef<string[]>([]);
  const caretDecos = useRef<string[]>([]);
  const agentPos = useRef<{ line: number; col: number } | null>(null);
  const userEditAt = useRef(0);
  const wrap = useRef<HTMLDivElement>(null);
  const [sel, setSel] = useState<{ text: string; top: number; left: number } | null>(null);
  const [demo, setDemo] = useState(false);
  // on phones: about half the screen, and a narrower gutter so more code fits per line
  const phone = useIsPhone();

  const onMount: OnMount = (editor, monaco) => {
    ed.current = editor; mon.current = monaco; defineTheme(monaco); monaco.editor.setTheme('spark');
    userModel.current = editor.getModel();
    editor.onDidChangeCursorSelection(() => {
      const s = editor.getSelection(); const m = editor.getModel();
      if (!s || !m || s.isEmpty() || m !== userModel.current) { setSel(null); return; }
      const text = m.getValueInRange(s); if (text.trim().length < 2) { setSel(null); return; }
      const pos = editor.getScrolledVisiblePosition(s.getEndPosition());
      if (pos) setSel({ text, top: pos.top + pos.height + 6, left: Math.min(pos.left, 520) });
    });
    editor.onDidScrollChange(() => setSel(null));
    editor.onDidChangeModelContent((ev) => { if (!ev.isFlush && !editor.getOption(monaco.editor.EditorOption.readOnly)) userEditAt.current = Date.now(); });
  };

  const setDecos = useCallback((list: Parameters<Ed['deltaDecorations']>[1]) => {
    if (!ed.current) return; decos.current = ed.current.deltaDecorations(decos.current, list);
  }, []);

  useImperativeHandle(ref, () => ({
    showDemo(text) {
      const m = mon.current!, e = ed.current!; if (!m || !e) return;
      if (!demoModel.current) demoModel.current = m.editor.createModel('', 'python');
      demoModel.current.setValue(text); e.setModel(demoModel.current); e.updateOptions({ readOnly: true }); setDemo(true); setSel(null);
    },
    async typeDemo(prefix, code, speed) {
      const m = mon.current!, e = ed.current!; if (!m || !e) return;
      cancel.current = false;
      if (!demoModel.current) demoModel.current = m.editor.createModel('', 'python');
      const dm = demoModel.current; dm.setValue(prefix); e.setModel(dm); e.updateOptions({ readOnly: true }); setDemo(true); setSel(null);
      const startLine = dm.getLineCount();
      let typed = '';
      for (let k = 0; k < code.length; k++) {
        if (cancel.current) { dm.setValue(prefix + code); break; }
        typed += code[k]; dm.setValue(prefix + typed);
        const ln = dm.getLineCount(); const col = dm.getLineMaxColumn(ln);
        setDecos([
          { range: new m.Range(startLine, 1, ln, 1), options: { isWholeLine: true, className: 'demo-new' } },
          { range: new m.Range(ln, col, ln, col), options: { afterContentClassName: 'teacher-caret' } },
        ]);
        e.revealLineInCenterIfOutsideViewport(ln);
        const ch = code[k];
        if (ch !== ' ' && ch !== '\n') play('type');
        await new Promise((r) => setTimeout(r, ch === '\n' ? speed * 9 : ch === ' ' ? speed * 0.5 : speed * (0.6 + Math.random() * 0.8)));
      }
      const ln = dm.getLineCount();
      setDecos([{ range: new m.Range(startLine, 1, ln, 1), options: { isWholeLine: true, className: 'demo-new' } }]);
    },
    stopDemo() { cancel.current = true; },
    exitDemo() {
      cancel.current = true; const e = ed.current; if (!e || !userModel.current) return;
      e.setModel(userModel.current); e.updateOptions({ readOnly: !!readOnly }); setDecos([]); setDemo(false);
    },
    highlight(line) {
      const m = mon.current, e = ed.current; if (!m || !e) return;
      if (line == null) { setDecos([]); return; }
      setDecos([{ range: new m.Range(line, 1, line, 1), options: { isWholeLine: true, className: 'trace-line', linesDecorationsClassName: 'trace-gutter' } }]);
      e.revealLineInCenterIfOutsideViewport(line);
    },
    focus() { ed.current?.focus(); },
    getValue() { return userModel.current?.getValue() ?? ''; },
    async agentInsert(beforeLine, text, speed = 16) {
      const m = mon.current, e = ed.current, um = userModel.current; if (!m || !e || !um) return;
      if (e.getModel() !== um) { e.setModel(um); setDemo(false); }
      const count = um.getLineCount();
      let line = Math.max(1, Math.min(beforeLine, count + 1)), col = 1;
      let body = text.replace(/\n+$/, '') + '\n';
      if (line > count) {
        const lastLen = um.getLineMaxColumn(count);
        const lastText = um.getLineContent(count);
        if (lastText.trim() === '') { line = count; col = 1; body = body.replace(/\n$/, ''); }
        else { line = count; col = lastLen; body = '\n' + body.replace(/\n$/, ''); }
      }
      e.updateOptions({ readOnly: true });
      for (const ch of body) {
        um.pushEditOperations([], [{ range: new m.Range(line, col, line, col), text: ch }], () => null);
        if (ch === '\n') { line++; col = 1; } else col++;
        agentPos.current = { line, col };
        caretDecos.current = e.deltaDecorations(caretDecos.current, [{ range: new m.Range(line, col, line, col), options: { afterContentClassName: 'spark-caret' } }]);
        e.revealLineInCenterIfOutsideViewport(line);
        if (ch !== ' ' && ch !== '\n') play('type');
        await new Promise((r) => setTimeout(r, ch === '\n' ? speed * 6 : speed * (0.6 + Math.random() * 0.8)));
      }
      caretDecos.current = e.deltaDecorations(caretDecos.current, []);
      agentPos.current = null;
      e.updateOptions({ readOnly: !!readOnly });
      onChange(um.getValue());
    },
    agentDelete(start, end) {
      const m = mon.current, um = userModel.current; if (!m || !um) return;
      const n = um.getLineCount(); start = Math.max(1, start); end = Math.min(n, end); if (end < start) return;
      const range = end < n ? new m.Range(start, 1, end + 1, 1) : new m.Range(Math.max(1, start - 1), start > 1 ? um.getLineMaxColumn(start - 1) : 1, end, um.getLineMaxColumn(end));
      um.pushEditOperations([], [{ range, text: '' }], () => null);
      onChange(um.getValue());
    },
    agentMark(lines, note) {
      const m = mon.current, e = ed.current, um = userModel.current; if (!m || !e || !um) return;
      if (e.getModel() !== um) { e.setModel(um); setDemo(false); }
      const n = um.getLineCount(); const valid = lines.filter((l) => l >= 1 && l <= n); if (!valid.length) return;
      const last = valid[valid.length - 1]; const col = um.getLineMaxColumn(last);
      agentDecos.current = e.deltaDecorations(agentDecos.current, [
        ...valid.map((l) => ({ range: new m.Range(l, 1, l, 1), options: { isWholeLine: true, className: 'agent-mark', linesDecorationsClassName: 'agent-gutter' } })),
        { range: new m.Range(last, col, last, col), options: { after: { content: '   ' + note, inlineClassName: 'agent-note' } } },
      ]);
      e.revealLineInCenterIfOutsideViewport(valid[0]);
    },
    caretPoint() {
      const e = ed.current, w = wrap.current; if (!e || !w) return null; const p = e.getPosition(); if (!p) return null;
      const v = e.getScrolledVisiblePosition(p); if (!v) return null; const r = w.getBoundingClientRect();
      return { x: r.left + v.left + 60, y: r.top + v.top };
    },
    agentPoint() {
      const e = ed.current, w = wrap.current, a = agentPos.current; if (!e || !w || !a) return null;
      const v = e.getScrolledVisiblePosition({ lineNumber: a.line, column: a.col }); if (!v) return null; const r = w.getBoundingClientRect();
      return { x: r.left + v.left + 60, y: r.top + v.top };
    },
    linePoint(line) {
      const e = ed.current, w = wrap.current; if (!e || !w) return null;
      const col = Math.max(1, (e.getModel()?.getLineFirstNonWhitespaceColumn(line) || 1));
      const v = e.getScrolledVisiblePosition({ lineNumber: line, column: col }); if (!v) return null; const r = w.getBoundingClientRect();
      return { x: r.left + v.left + 60, y: r.top + v.top };
    },
    lastUserEditAt() { return userEditAt.current; },
    agentClearMarks() { if (ed.current) agentDecos.current = ed.current.deltaDecorations(agentDecos.current, []); },
  }), [readOnly, setDecos, onChange]);

  useEffect(() => () => { demoModel.current?.dispose(); }, []);

  return (
    <div ref={wrap} className="well well-edge relative overflow-hidden rounded-[20px]">
      <Editor
        height={phone ? 'clamp(300px, 54dvh, 460px)' : height}
        language={language}
        value={value}
        onChange={(v) => { if (!demo) onChange(v ?? ''); }}
        onMount={onMount}
        theme="vs-dark"
        options={{
          fontFamily: 'UMono, ui-monospace, Menlo, monospace', fontSize: 16, lineHeight: 25, minimap: { enabled: false },
          scrollBeyondLastLine: false, padding: { top: 16, bottom: 16 }, renderLineHighlight: 'line', tabSize: 4, insertSpaces: true,
          automaticLayout: true, smoothScrolling: true, cursorBlinking: 'smooth', cursorSmoothCaretAnimation: 'on', readOnly,
          overviewRulerLanes: 0, hideCursorInOverviewRuler: true, scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
          guides: { indentation: true }, wordWrap: 'on', lineNumbersMinChars: phone ? 3 : 5, lineDecorationsWidth: phone ? 6 : 10, folding: !phone, quickSuggestions: false, suggestOnTriggerCharacters: false, parameterHints: { enabled: false },
        }}
      />
      {sel && onExplain && (
        <button
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => { onExplain(sel.text); setSel(null); }}
          style={{ top: sel.top, left: Math.max(56, sel.left) }}
          className="rise btn btn-primary btn-xs absolute z-10"
        >
          Explain this part
        </button>
      )}
    </div>
  );
});
export default CodeEditor;
