import { useState, useEffect, useRef, useCallback } from 'react';

// ── graph data ────────────────────────────────────────────────────────────────

const GROUP_COLORS = {
  core:       { fill: '#1e3a5f', stroke: '#3b82f6', text: '#93c5fd' },
  derivatives:{ fill: '#1a3a2a', stroke: '#22c55e', text: '#86efac' },
  math:       { fill: '#3a1a3a', stroke: '#a855f7', text: '#d8b4fe' },
  applied:    { fill: '#3a2a1a', stroke: '#f59e0b', text: '#fcd34d' },
  numerical:  { fill: '#2a1a1a', stroke: '#ef4444', text: '#fca5a5' },
  systems:    { fill: '#1a2a3a', stroke: '#06b6d4', text: '#67e8f9' },
};

const INIT_NODES = [
  { id: 'prob',       label: 'Probability',        sublabel: '& Statistics',   topic: 'Probability & Statistics', group: 'math',        x: 150, y: 200 },
  { id: 'linalg',     label: 'Linear',             sublabel: 'Algebra',        topic: 'Linear Algebra',           group: 'math',        x: 150, y: 380 },
  { id: 'stochastic', label: 'Stochastic',         sublabel: 'Calculus',       topic: 'Stochastic Calculus',      group: 'core',        x: 360, y: 200 },
  { id: 'ito',        label: "Itô's",              sublabel: 'Lemma',          topic: 'Stochastic Calculus',      group: 'core',        x: 520, y: 120 },
  { id: 'bspde',      label: 'Black-Scholes',      sublabel: 'PDE',            topic: 'Option Pricing',           group: 'derivatives', x: 660, y: 200 },
  { id: 'greeks',     label: 'Greeks',             sublabel: '',               topic: 'Option Pricing',           group: 'derivatives', x: 780, y: 120 },
  { id: 'optpricing', label: 'Option',             sublabel: 'Pricing',        topic: 'Option Pricing',           group: 'derivatives', x: 780, y: 280 },
  { id: 'montecarlo', label: 'Monte',              sublabel: 'Carlo',          topic: 'Stochastic Calculus',      group: 'numerical',   x: 660, y: 380 },
  { id: 'fourier',    label: 'Fourier',            sublabel: 'Methods',        topic: 'Stochastic Calculus',      group: 'numerical',   x: 900, y: 220 },
  { id: 'numerical',  label: 'Numerical',          sublabel: 'Methods',        topic: 'Stochastic Calculus',      group: 'numerical',   x: 900, y: 380 },
  { id: 'ml',         label: 'Machine',            sublabel: 'Learning',       topic: 'Machine Learning',         group: 'applied',     x: 360, y: 380 },
  { id: 'portfolio',  label: 'Portfolio',          sublabel: 'Theory',         topic: 'Linear Algebra',           group: 'applied',     x: 360, y: 520 },
  { id: 'risk',       label: 'Risk',               sublabel: 'Management',     topic: 'Option Pricing',           group: 'applied',     x: 560, y: 460 },
  { id: 'var',        label: 'VaR',                sublabel: '/ CVaR',         topic: 'Option Pricing',           group: 'applied',     x: 660, y: 540 },
  { id: 'cpp',        label: 'C++ &',              sublabel: 'Low Latency',    topic: 'C++ & Low Latency',        group: 'systems',     x: 900, y: 500 },
];

const EDGES = [
  ['prob',       'stochastic'],
  ['stochastic', 'ito'],
  ['ito',        'bspde'],
  ['stochastic', 'bspde'],
  ['bspde',      'greeks'],
  ['bspde',      'optpricing'],
  ['optpricing', 'montecarlo'],
  ['optpricing', 'fourier'],
  ['montecarlo', 'numerical'],
  ['numerical',  'cpp'],
  ['linalg',     'ml'],
  ['linalg',     'portfolio'],
  ['prob',       'ml'],
  ['portfolio',  'risk'],
  ['risk',       'var'],
  ['ml',         'cpp'],
  ['greeks',     'risk'],
  ['montecarlo', 'var'],
];

// ── research papers ───────────────────────────────────────────────────────────
// Each node opens the paper below when clicked.
// Direct DOI links go straight to the publisher. Entries using scholar(...) open a
// Google Scholar search for the exact title, which will not break. To point a node
// at a specific PDF (arXiv, SSRN, etc.), just replace its `url`.

const scholar = (q) => `https://scholar.google.com/scholar?q=${encodeURIComponent(q)}`;
const doi = (d) => `https://doi.org/${d}`;

const PAPERS = {
  prob:       { title: 'The Variation of Certain Speculative Prices', authors: 'Mandelbrot', year: 1963,
                url: scholar('Mandelbrot The Variation of Certain Speculative Prices 1963') },
  linalg:     { title: 'Noise Dressing of Financial Correlation Matrices', authors: 'Laloux, Cizeau, Bouchaud, Potters', year: 1999,
                url: scholar('Laloux Cizeau Bouchaud Potters Noise Dressing of Financial Correlation Matrices') },
  stochastic: { title: 'Martingales and Stochastic Integrals in the Theory of Continuous Trading', authors: 'Harrison, Pliska', year: 1981,
                url: scholar('Harrison Pliska Martingales and Stochastic Integrals in the Theory of Continuous Trading') },
  ito:        { title: 'On Stochastic Integral', authors: 'Itô', year: 1944,
                url: scholar('Ito 1944 Stochastic integral Proceedings of the Imperial Academy') },
  bspde:      { title: 'The Pricing of Options and Corporate Liabilities', authors: 'Black, Scholes', year: 1973,
                url: doi('10.1086/260062') },
  greeks:     { title: 'Estimating Security Price Derivatives Using Simulation', authors: 'Broadie, Glasserman', year: 1996,
                url: scholar('Broadie Glasserman Estimating Security Price Derivatives Using Simulation') },
  optpricing: { title: 'A Closed-Form Solution for Options with Stochastic Volatility', authors: 'Heston', year: 1993,
                url: doi('10.1093/rfs/6.2.327') },
  montecarlo: { title: 'Options: A Monte Carlo Approach', authors: 'Boyle', year: 1977,
                url: doi('10.1016/0304-405X(77)90005-8') },
  fourier:    { title: 'Option Valuation Using the Fast Fourier Transform', authors: 'Carr, Madan', year: 1999,
                url: scholar('Carr Madan Option Valuation Using the Fast Fourier Transform') },
  numerical:  { title: 'Valuing American Options by Simulation: A Simple Least-Squares Approach', authors: 'Longstaff, Schwartz', year: 2001,
                url: doi('10.1093/rfs/14.1.113') },
  ml:         { title: 'Empirical Asset Pricing via Machine Learning', authors: 'Gu, Kelly, Xiu', year: 2020,
                url: doi('10.1093/rfs/hhaa009') },
  portfolio:  { title: 'Portfolio Selection', authors: 'Markowitz', year: 1952,
                url: doi('10.1111/j.1540-6261.1952.tb01525.x') },
  risk:       { title: 'Coherent Measures of Risk', authors: 'Artzner, Delbaen, Eber, Heath', year: 1999,
                url: scholar('Artzner Delbaen Eber Heath Coherent Measures of Risk') },
  var:        { title: 'Optimization of Conditional Value-at-Risk', authors: 'Rockafellar, Uryasev', year: 2000,
                url: scholar('Rockafellar Uryasev Optimization of Conditional Value-at-Risk') },
  cpp:        { title: 'Low-Latency Trading', authors: 'Hasbrouck, Saar', year: 2013,
                url: scholar('Hasbrouck Saar Low-latency trading Journal of Financial Markets') },
};

// ── force simulation ──────────────────────────────────────────────────────────

function runForce(nodes, edges, iterations = 300) {
  const ns = nodes.map(n => ({ ...n, vx: 0, vy: 0 }));
  const W = 1050, H = 600, PADDING = 80;
  const REPULSE = 8000, SPRING = 0.03, REST = 140, DAMP = 0.85, GRAVITY = 0.008;
  const cx = W / 2, cy = H / 2;

  const edgeSet = new Set(edges.map(([a, b]) => `${a}-${b}`));
  const hasEdge = (a, b) => edgeSet.has(`${a}-${b}`) || edgeSet.has(`${b}-${a}`);

  for (let it = 0; it < iterations; it++) {
    // Repulsion
    for (let i = 0; i < ns.length; i++) {
      for (let j = i + 1; j < ns.length; j++) {
        const dx = ns[i].x - ns[j].x, dy = ns[i].y - ns[j].y;
        const d2 = dx * dx + dy * dy + 1;
        const f = REPULSE / d2;
        const nx2 = dx / Math.sqrt(d2), ny2 = dy / Math.sqrt(d2);
        ns[i].vx += f * nx2; ns[i].vy += f * ny2;
        ns[j].vx -= f * nx2; ns[j].vy -= f * ny2;
      }
    }
    // Spring (edges)
    for (const [a, b] of edges) {
      const ni = ns.find(n => n.id === a), nj = ns.find(n => n.id === b);
      if (!ni || !nj) continue;
      const dx = nj.x - ni.x, dy = nj.y - ni.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const f = SPRING * (d - REST);
      ni.vx += f * dx / d; ni.vy += f * dy / d;
      nj.vx -= f * dx / d; nj.vy -= f * dy / d;
    }
    // Gravity + damping + bounds
    for (const n of ns) {
      n.vx += GRAVITY * (cx - n.x); n.vy += GRAVITY * (cy - n.y);
      n.vx *= DAMP; n.vy *= DAMP;
      n.x += n.vx; n.y += n.vy;
      n.x = Math.max(PADDING, Math.min(W - PADDING, n.x));
      n.y = Math.max(PADDING, Math.min(H - PADDING, n.y));
    }
  }
  return ns;
}

// ── component ─────────────────────────────────────────────────────────────────

export default function ConceptGraph({ onSelectTopic }) {
  const [nodes, setNodes] = useState(() => runForce(INIT_NODES, EDGES));
  const [hovered, setHovered]   = useState(null);
  const [selected, setSelected] = useState(null);
  const [pulse, setPulse]       = useState(true);

  const drag = useRef(null);
  const moved = useRef(false);
  const startPos = useRef({ x: 0, y: 0 });
  const svgRef = useRef(null);

  // Select a node and open its research paper in a new tab
  const openNode = (node) => {
    setSelected(node.id);
    const p = PAPERS[node.id];
    if (p) window.open(p.url, '_blank', 'noopener,noreferrer');
  };

  // Subtle drift pulse
  useEffect(() => {
    const t = setInterval(() => setPulse(p => !p), 2400);
    return () => clearInterval(t);
  }, []);

  // Drag handlers
  const onMouseMove = useCallback((e) => {
    if (!drag.current) return;
    if (Math.hypot(e.clientX - startPos.current.x, e.clientY - startPos.current.y) > 5) moved.current = true;
    if (!moved.current) return;
    const svg = svgRef.current;
    const rect = svg.getBoundingClientRect();
    const scaleX = 1050 / rect.width;
    const scaleY = 600  / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top)  * scaleY;
    setNodes(prev => prev.map(n => n.id === drag.current ? { ...n, x: mx, y: my } : n));
  }, []);

  const onMouseUp = useCallback(() => { drag.current = null; }, []);

  return (
    <div className="flex flex-col h-full gap-4">
      {/* header */}
      <div className="flex justify-between items-end border-b border-zinc-800 pb-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tighter uppercase italic">Concept Graph</h2>
          <span className="text-[10px] text-zinc-500 font-mono mt-1 uppercase block">
            Click a node to open its research paper · Drag to rearrange
          </span>
        </div>
        <div className="flex gap-2 flex-wrap justify-end">
          {Object.entries(GROUP_COLORS).map(([g, c]) => (
            <span key={g} className="flex items-center gap-1.5 text-[9px] font-mono uppercase tracking-wider" style={{ color: c.text }}>
              <span className="w-2 h-2 rounded-sm inline-block" style={{ background: c.stroke }} />
              {g}
            </span>
          ))}
        </div>
      </div>

      {/* graph */}
      <div className="flex-1 bg-zinc-900/20 border border-zinc-800 rounded-2xl overflow-hidden">
        <svg
          ref={svgRef}
          viewBox="0 0 1050 600"
          className="w-full h-full"
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
        >
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0,0 L10,5 L0,10 z" fill="#3f3f46" />
            </marker>
            {Object.entries(GROUP_COLORS).map(([g, c]) => (
              <filter key={g} id={`glow-${g}`}>
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            ))}
          </defs>

          {/* edges */}
          {EDGES.map(([a, b]) => {
            const na = nodes.find(n => n.id === a), nb = nodes.find(n => n.id === b);
            if (!na || !nb) return null;
            const isHot = hovered === a || hovered === b || selected === a || selected === b;
            return (
              <line
                key={`${a}-${b}`}
                x1={na.x} y1={na.y} x2={nb.x} y2={nb.y}
                stroke={isHot ? '#52525b' : '#27272a'}
                strokeWidth={isHot ? 1.5 : 1}
                markerEnd="url(#arrow)"
                style={{ transition: 'stroke 0.3s, stroke-width 0.3s' }}
              />
            );
          })}

          {/* nodes */}
          {nodes.map(node => {
            const c = GROUP_COLORS[node.group] || GROUP_COLORS.core;
            const isHov = hovered === node.id;
            const isSel = selected === node.id;
            const r = isSel ? 36 : isHov ? 34 : 30;
            return (
              <g
                key={node.id}
                transform={`translate(${node.x},${node.y})`}
                style={{ cursor: 'pointer' }}
                onMouseEnter={() => setHovered(node.id)}
                onMouseLeave={() => setHovered(null)}
                onMouseDown={(e) => {
                  drag.current = node.id;
                  moved.current = false;
                  startPos.current = { x: e.clientX, y: e.clientY };
                }}
                onMouseUp={() => { drag.current = null; }}
                onClick={() => {
                  // a drag also ends in a click event, so ignore it
                  if (moved.current) { moved.current = false; return; }
                  openNode(node);
                }}
              >
                {/* glow ring on hover */}
                {(isHov || isSel) && (
                  <circle r={r + 8} fill="none" stroke={c.stroke} strokeWidth={isSel ? 2 : 1}
                    opacity={pulse ? 0.5 : 0.25}
                    style={{ transition: 'opacity 2.4s, r 0.2s' }}
                  />
                )}
                <circle
                  r={r}
                  fill={c.fill}
                  stroke={c.stroke}
                  strokeWidth={isSel ? 2.5 : isHov ? 1.5 : 1}
                  style={{ transition: 'r 0.2s, stroke-width 0.2s' }}
                />
                <text textAnchor="middle" dominantBaseline="middle" dy={node.sublabel ? '-7' : '0'}
                  fontSize="10" fontWeight="700" fontFamily="monospace"
                  fill={c.text} style={{ pointerEvents: 'none', userSelect: 'none' }}>
                  {node.label}
                </text>
                {node.sublabel && (
                  <text textAnchor="middle" dominantBaseline="middle" dy="7"
                    fontSize="9" fontFamily="monospace"
                    fill={c.text} opacity="0.8" style={{ pointerEvents: 'none', userSelect: 'none' }}>
                    {node.sublabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* selected node info */}
      {selected && (() => {
        const n = nodes.find(x => x.id === selected);
        const c = GROUP_COLORS[n.group];
        const p = PAPERS[n.id];
        return (
          <div className="flex items-center justify-between gap-4 bg-zinc-900/60 border border-zinc-800 rounded-xl px-5 py-3">
            <div className="min-w-0">
              <span className="text-[9px] uppercase tracking-widest font-black text-zinc-500">
                {n.label} {n.sublabel} · Research Paper
              </span>
              {p ? (
                <p className="font-bold text-sm mt-0.5" style={{ color: c.text }}>
                  {p.title}
                  <span className="text-zinc-500 font-normal text-xs"> — {p.authors} ({p.year})</span>
                </p>
              ) : (
                <p className="text-zinc-500 text-sm mt-0.5">No paper linked yet</p>
              )}
            </div>
            <div className="flex gap-2 shrink-0">
              {p && (
                <a
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="border border-zinc-700 text-zinc-200 text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  Open Paper ↗
                </a>
              )}
              <button
                onClick={() => { onSelectTopic && onSelectTopic(n.topic); }}
                className="bg-white text-black text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-lg hover:bg-zinc-200 transition-colors cursor-pointer"
              >
                Generate Question →
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
