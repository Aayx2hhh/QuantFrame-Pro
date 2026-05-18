import { useState, useEffect, useRef, useCallback } from 'react';

// ── fuzzy match ───────────────────────────────────────────────────────────────
function fuzzyMatch(str, query) {
  if (!query) return true;
  const s = str.toLowerCase();
  const q = query.toLowerCase();
  let si = 0;
  for (let qi = 0; qi < q.length; qi++) {
    while (si < s.length && s[si] !== q[qi]) si++;
    if (si === s.length) return false;
    si++;
  }
  return true;
}

// ── command definitions ───────────────────────────────────────────────────────
const NAV_COMMANDS = [
  { id: 'nav-interview', icon: '📋', label: 'Interview Desk',   desc: 'Generate & answer quant questions',  tab: 'interview' },
  { id: 'nav-simulator', icon: '📈', label: 'Greeks Simulator', desc: 'Black-Scholes options calculator',    tab: 'simulator' },
  { id: 'nav-heatmap',   icon: '📊', label: 'Market Heatmap',   desc: 'Live sector performance heatmap',    tab: 'heatmap'   },
  { id: 'nav-activity',  icon: '🟩', label: 'Activity Tracker', desc: 'Your GitHub-style practice calendar', tab: 'activity'  },
  { id: 'nav-graph',     icon: '🕸️', label: 'Concept Graph',    desc: 'Interactive topic relationship map', tab: 'graph'     },
  { id: 'nav-bank',      icon: '🏦', label: 'Question Bank',    desc: 'Community-curated question library', tab: 'bank'      },
];

const TOPIC_COMMANDS = [
  { id: 't-stochastic', icon: '∫', label: 'Topic: Stochastic Calculus',    value: 'Stochastic Calculus' },
  { id: 't-prob',       icon: '🎲', label: 'Topic: Probability & Stats',    value: 'Probability & Statistics' },
  { id: 't-linalg',     icon: '⬡', label: 'Topic: Linear Algebra',          value: 'Linear Algebra' },
  { id: 't-ml',         icon: '🧠', label: 'Topic: Machine Learning',        value: 'Machine Learning' },
  { id: 't-options',    icon: '📉', label: 'Topic: Option Pricing',          value: 'Option Pricing' },
  { id: 't-cpp',        icon: '⚡', label: 'Topic: C++ & Low Latency',       value: 'C++ & Low Latency' },
];

const FIRM_COMMANDS = [
  { id: 'f-jpm',     icon: '🏛', label: 'Firm: J.P. Morgan', value: 'J.P. Morgan' },
  { id: 'f-js',      icon: '🃏', label: 'Firm: Jane Street', value: 'Jane Street' },
  { id: 'f-citadel', icon: '🦅', label: 'Firm: Citadel',     value: 'Citadel'     },
  { id: 'f-ts',      icon: '🤖', label: 'Firm: Two Sigma',   value: 'Two Sigma'   },
  { id: 'f-opt',     icon: '🎯', label: 'Firm: Optiver',     value: 'Optiver'     },
];

// ── component ─────────────────────────────────────────────────────────────────
export default function CommandPalette({ onClose, setActiveTab, setTopic, setFirm, history, loadHistoryItem }) {
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  // Build history commands dynamically
  const historyCommands = (history || []).slice(0, 8).map(item => ({
    id: `h-${item.id}`,
    icon: item.completed ? '✅' : '📝',
    label: item.text,
    desc: 'Load from history',
    _history: item,
  }));

  // Merge all commands
  const allCommands = [
    ...NAV_COMMANDS.map(c => ({ ...c, group: 'Navigate' })),
    ...TOPIC_COMMANDS.map(c => ({ ...c, group: 'Set Topic' })),
    ...FIRM_COMMANDS.map(c => ({ ...c, group: 'Set Firm' })),
    ...historyCommands.map(c => ({ ...c, group: 'History' })),
  ];

  const filtered = allCommands.filter(c => fuzzyMatch(c.label + ' ' + (c.desc || ''), query));

  // Group results
  const grouped = filtered.reduce((acc, cmd) => {
    const g = cmd.group || 'Other';
    if (!acc[g]) acc[g] = [];
    acc[g].push(cmd);
    return acc;
  }, {});

  const flatFiltered = filtered; // for cursor navigation

  useEffect(() => { inputRef.current?.focus(); }, []);
  useEffect(() => { setCursor(0); }, [query]);

  // Scroll cursor into view
  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-idx="${cursor}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [cursor]);

  const execute = useCallback((cmd) => {
    if (cmd.tab)      { setActiveTab(cmd.tab); }
    if (cmd.value && cmd.group === 'Set Topic') { setTopic(cmd.value); setActiveTab('interview'); }
    if (cmd.value && cmd.group === 'Set Firm')  { setFirm(cmd.value);  setActiveTab('interview'); }
    if (cmd._history) { loadHistoryItem(cmd._history); setActiveTab('interview'); }
    onClose();
  }, [setActiveTab, setTopic, setFirm, loadHistoryItem, onClose]);

  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setCursor(c => Math.min(c + 1, flatFiltered.length - 1)); }
    if (e.key === 'ArrowUp')   { e.preventDefault(); setCursor(c => Math.max(c - 1, 0)); }
    if (e.key === 'Enter')     { if (flatFiltered[cursor]) execute(flatFiltered[cursor]); }
    if (e.key === 'Escape')    { onClose(); }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#111] border border-zinc-700 rounded-2xl shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* ── input ── */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-800">
          <span className="text-zinc-500 text-sm">⌘</span>
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={onKey}
            placeholder="Type a command, topic, firm, or search history..."
            className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-zinc-600 font-mono"
          />
          <kbd className="text-[9px] text-zinc-600 border border-zinc-700 rounded px-1.5 py-0.5 font-mono">ESC</kbd>
        </div>

        {/* ── results ── */}
        <div ref={listRef} className="max-h-80 overflow-y-auto py-2">
          {Object.entries(grouped).length === 0 && (
            <p className="text-center text-zinc-600 text-sm py-8 font-mono">No results for "{query}"</p>
          )}
          {Object.entries(grouped).map(([group, cmds]) => (
            <div key={group}>
              <p className="text-[9px] text-zinc-600 uppercase tracking-widest font-black px-4 py-1.5">{group}</p>
              {cmds.map(cmd => {
                const idx = flatFiltered.indexOf(cmd);
                const active = idx === cursor;
                return (
                  <button
                    key={cmd.id}
                    data-idx={idx}
                    onClick={() => execute(cmd)}
                    onMouseEnter={() => setCursor(idx)}
                    className={`w-full text-left flex items-center gap-3 px-4 py-2.5 transition-colors cursor-pointer ${active ? 'bg-zinc-800' : 'hover:bg-zinc-900'}`}
                  >
                    <span className="text-lg w-6 flex-shrink-0 text-center">{cmd.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-semibold truncate ${active ? 'text-white' : 'text-zinc-300'}`}>{cmd.label}</p>
                      {cmd.desc && <p className="text-[10px] text-zinc-600 truncate">{cmd.desc}</p>}
                    </div>
                    {active && <kbd className="text-[9px] text-zinc-500 border border-zinc-700 rounded px-1.5 py-0.5 font-mono flex-shrink-0">↵</kbd>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* ── footer ── */}
        <div className="border-t border-zinc-800 px-4 py-2 flex gap-4">
          {[['↑↓', 'navigate'], ['↵', 'select'], ['esc', 'close']].map(([key, action]) => (
            <span key={key} className="flex items-center gap-1.5">
              <kbd className="text-[9px] text-zinc-500 border border-zinc-700 rounded px-1.5 py-0.5 font-mono">{key}</kbd>
              <span className="text-[9px] text-zinc-600">{action}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
