import { useState, useMemo } from 'react';
import bankData from './data/questionBank.json';

const ALL_TOPICS = ['All', ...new Set(bankData.map(q => q.topic))];
const ALL_FIRMS  = ['All', ...new Set(bankData.map(q => q.firm))];
const ALL_DIFFS  = ['All', 'Intern / New Grad', 'Mid-Level', 'Senior'];

const DIFF_COLOR = {
  'Intern / New Grad': 'text-emerald-400 border-emerald-800 bg-emerald-950/40',
  'Mid-Level':         'text-amber-400  border-amber-800  bg-amber-950/40',
  'Senior':            'text-red-400    border-red-800    bg-red-950/40',
};

export default function QuestionBank({ onLoadQuestion }) {
  const [topic,  setTopic]  = useState('All');
  const [firm,   setFirm]   = useState('All');
  const [diff,   setDiff]   = useState('All');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [copied,   setCopied]   = useState(null);

  const filtered = useMemo(() => bankData.filter(q => {
    if (topic !== 'All' && q.topic !== topic) return false;
    if (firm  !== 'All' && q.firm  !== firm)  return false;
    if (diff  !== 'All' && q.difficulty !== diff) return false;
    if (search) {
      const s = search.toLowerCase();
      if (!q.question.toLowerCase().includes(s) &&
          !q.firm.toLowerCase().includes(s) &&
          !q.topic.toLowerCase().includes(s) &&
          !(q.tags || []).some(t => t.includes(s))) return false;
    }
    return true;
  }), [topic, firm, diff, search]);

  const copyContribution = (q) => {
    const json = JSON.stringify({
      id: `qb_${Date.now()}`,
      firm: q.firm,
      topic: q.topic,
      difficulty: q.difficulty,
      tags: [],
      question: "YOUR QUESTION HERE",
      solution: "YOUR SOLUTION HERE"
    }, null, 2);
    navigator.clipboard.writeText(
      `/* Add your question to /src/data/questionBank.json following this template: */\n${json}\n\n/* Then open a PR at the repo! 🚀 */`
    );
    setCopied('template');
    setTimeout(() => setCopied(null), 2500);
  };

  return (
    <div className="flex flex-col gap-6 h-full">
      {/* ── header ── */}
      <div className="flex justify-between items-end border-b border-zinc-800 pb-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tighter uppercase italic">Question Bank</h2>
          <span className="text-[10px] text-zinc-500 font-mono mt-1 block uppercase">
            {bankData.length} community-curated questions · Click to load into terminal
          </span>
        </div>
        <button
          onClick={() => copyContribution(null)}
          className="flex items-center gap-2 text-[9px] uppercase tracking-widest font-black border border-zinc-700 px-3 py-1.5 rounded-lg text-zinc-400 hover:text-white hover:border-zinc-500 transition-colors cursor-pointer"
        >
          {copied === 'template' ? '✅ Copied!' : '+ Contribute'}
        </button>
      </div>

      {/* ── filters ── */}
      <div className="flex flex-wrap gap-3">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search questions, tags, firms..."
          className="flex-1 min-w-48 bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder:text-zinc-600 outline-none focus:border-zinc-500 font-mono"
        />
        {[
          { label: 'Topic', val: topic, set: setTopic, opts: ALL_TOPICS },
          { label: 'Firm',  val: firm,  set: setFirm,  opts: ALL_FIRMS  },
          { label: 'Level', val: diff,  set: setDiff,  opts: ALL_DIFFS  },
        ].map(f => (
          <select key={f.label} value={f.val} onChange={e => f.set(e.target.value)}
            className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-white outline-none cursor-pointer hover:border-zinc-500 transition-colors">
            {f.opts.map(o => <option key={o}>{o}</option>)}
          </select>
        ))}
        <span className="self-center text-[10px] text-zinc-600 font-mono">{filtered.length} results</span>
      </div>

      {/* ── question list ── */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        {filtered.length === 0 && (
          <div className="text-center py-16 text-zinc-600 font-mono text-sm">No questions match your filters.</div>
        )}
        {filtered.map(q => {
          const isOpen = expanded === q.id;
          return (
            <div key={q.id} className="bg-zinc-900/40 border border-zinc-800 rounded-xl overflow-hidden transition-all">
              {/* question row */}
              <div
                className="flex items-start gap-3 p-4 cursor-pointer hover:bg-zinc-900/80 transition-colors"
                onClick={() => setExpanded(isOpen ? null : q.id)}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="text-[10px] font-black text-zinc-400 font-mono">{q.firm}</span>
                    <span className="text-zinc-700">·</span>
                    <span className="text-[10px] text-zinc-500 font-mono">{q.topic}</span>
                    <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded border font-mono ${DIFF_COLOR[q.difficulty] || 'text-zinc-400'}`}>
                      {q.difficulty}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-200 leading-snug line-clamp-2">{q.question}</p>
                  {(q.tags || []).length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {q.tags.map(t => (
                        <span key={t} className="text-[8px] bg-zinc-800 text-zinc-500 px-1.5 py-0.5 rounded font-mono">#{t}</span>
                      ))}
                    </div>
                  )}
                </div>
                <span className="text-zinc-600 text-xs mt-0.5 flex-shrink-0">{isOpen ? '▲' : '▼'}</span>
              </div>

              {/* expanded solution */}
              {isOpen && (
                <div className="border-t border-zinc-800 bg-zinc-950/50">
                  <div className="p-4">
                    <p className="text-[9px] uppercase tracking-widest font-black text-zinc-500 mb-3">Solution</p>
                    <pre className="text-xs text-zinc-300 font-mono whitespace-pre-wrap leading-relaxed">{q.solution}</pre>
                  </div>
                  <div className="flex gap-2 px-4 pb-4">
                    <button
                      onClick={() => onLoadQuestion && onLoadQuestion(q)}
                      className="flex-1 bg-white text-black text-[10px] font-black uppercase tracking-widest py-2 rounded-lg hover:bg-zinc-200 transition-colors cursor-pointer"
                    >
                      Load into Terminal →
                    </button>
                    <button
                      onClick={() => {
                        const encoded = btoa(unescape(encodeURIComponent(JSON.stringify({ q: q.question, s: q.solution, firm: q.firm, topic: q.topic, difficulty: q.difficulty }))));
                        const url = `${window.location.origin}${window.location.pathname}?share=${encoded}`;
                        navigator.clipboard.writeText(url);
                        setCopied(q.id);
                        setTimeout(() => setCopied(null), 2500);
                      }}
                      className="px-4 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 text-[10px] font-black uppercase tracking-widest py-2 rounded-lg transition-colors cursor-pointer"
                    >
                      {copied === q.id ? '✅ Copied!' : '🔗 Share'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
