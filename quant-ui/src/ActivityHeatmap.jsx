import { useState, useMemo } from 'react';

// ── helpers ──────────────────────────────────────────────────────────────────

/** Build an array of the last `weeks` weeks worth of Date objects (Mon-Sun). */
function buildGrid(weeks = 53) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Start on Monday of the week that is `weeks` weeks ago
  const start = new Date(today);
  start.setDate(today.getDate() - weeks * 7 + 1);
  // Align to Monday
  const dayOfWeek = start.getDay(); // 0=Sun … 6=Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  start.setDate(start.getDate() + diffToMonday);

  const days = [];
  const cur = new Date(start);
  while (cur <= today) {
    days.push(new Date(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return days;
}

/** ISO date key  "YYYY-MM-DD" */
const toKey = (d) => d.toISOString().slice(0, 10);

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAY_LABELS  = ['Mon','','Wed','','Fri','','Sun'];

// Colour scale: 0 = empty, 1-4 = intensity levels (quant blue-green theme)
const CELL_COLORS = [
  'bg-zinc-800/60 border border-zinc-700/40',          // 0 – no activity
  'bg-emerald-900 border border-emerald-800/60',        // 1
  'bg-emerald-700 border border-emerald-600/60',        // 2
  'bg-emerald-500 border border-emerald-400/60',        // 3
  'bg-emerald-400 border border-emerald-300/70 shadow-[0_0_6px_rgba(52,211,153,0.4)]', // 4
];

function levelFor(count) {
  if (!count || count === 0) return 0;
  if (count === 1) return 1;
  if (count === 2) return 2;
  if (count <= 4) return 3;
  return 4;
}

// ── sub-components ────────────────────────────────────────────────────────────

function Tooltip({ day, data, pos }) {
  if (!day) return null;
  const key = toKey(day);
  const entry = data[key] || { attempted: 0, completed: 0 };
  const label = day.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div
      className="pointer-events-none absolute z-50 bg-zinc-900 border border-zinc-600 rounded-lg px-3 py-2 text-[11px] font-mono shadow-2xl whitespace-nowrap"
      style={{ left: pos.x + 12, top: pos.y - 10 }}
    >
      <p className="text-zinc-300 mb-1 font-bold">{label}</p>
      <p className="text-emerald-400">▲ {entry.attempted} attempted</p>
      <p className="text-green-300">✔ {entry.completed} completed</p>
    </div>
  );
}

// ── main component ────────────────────────────────────────────────────────────

export default function ActivityHeatmap({ activityData, compact = false }) {
  const [tooltip, setTooltip] = useState({ day: null, pos: { x: 0, y: 0 } });

  const days = useMemo(() => buildGrid(compact ? 17 : 53), [compact]);

  // Group into columns of 7 (Mon-Sun)
  const columns = useMemo(() => {
    const cols = [];
    for (let i = 0; i < days.length; i += 7) {
      cols.push(days.slice(i, i + 7));
    }
    return cols;
  }, [days]);

  // Month label positions: emit a label when the month changes across columns
  const monthLabels = useMemo(() => {
    const labels = [];
    let lastMonth = -1;
    columns.forEach((col, ci) => {
      const m = col[0].getMonth();
      if (m !== lastMonth) {
        labels.push({ ci, label: MONTH_NAMES[m] });
        lastMonth = m;
      }
    });
    return labels;
  }, [columns]);

  // Aggregate stats
  const stats = useMemo(() => {
    const keys = Object.keys(activityData);
    const total_attempted = keys.reduce((s, k) => s + (activityData[k]?.attempted || 0), 0);
    const total_completed = keys.reduce((s, k) => s + (activityData[k]?.completed || 0), 0);
    const active_days     = keys.filter(k => (activityData[k]?.attempted || 0) > 0).length;

    // Longest streak
    const today = new Date(); today.setHours(0,0,0,0);
    let streak = 0, cur = new Date(today);
    while (activityData[toKey(cur)]?.attempted > 0) {
      streak++;
      cur.setDate(cur.getDate() - 1);
    }

    return { total_attempted, total_completed, active_days, streak };
  }, [activityData]);

  const cellSize = compact ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5';
  const gap      = compact ? 'gap-[2px]' : 'gap-[3px]';

  return (
    <div className={`flex flex-col ${compact ? 'gap-2' : 'gap-5'}`}>

      {/* ── stats strip ── */}
      {!compact && (
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Total Attempted', value: stats.total_attempted, color: 'text-blue-400' },
            { label: 'Completed',       value: stats.total_completed, color: 'text-emerald-400' },
            { label: 'Active Days',     value: stats.active_days,     color: 'text-purple-400' },
            { label: 'Current Streak',  value: `${stats.streak}d`,    color: 'text-amber-400'  },
          ].map(s => (
            <div key={s.label} className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 flex flex-col gap-1">
              <span className={`text-2xl font-black font-mono ${s.color}`}>{s.value}</span>
              <span className="text-[9px] text-zinc-500 uppercase tracking-widest font-bold">{s.label}</span>
            </div>
          ))}
        </div>
      )}

      {/* ── calendar ── */}
      <div className={`relative overflow-x-auto ${compact ? '' : 'bg-zinc-900/30 border border-zinc-800 rounded-2xl p-5'}`}>

        {/* month labels row */}
        {!compact && (
          <div className="flex mb-2 relative" style={{ paddingLeft: '28px' }}>
            {columns.map((_, ci) => {
              const ml = monthLabels.find(m => m.ci === ci);
              return (
                <div key={ci} className="flex-shrink-0" style={{ width: compact ? '12px' : '17px', marginRight: compact ? '2px' : '3px' }}>
                  {ml && <span className="text-[9px] text-zinc-500 font-mono whitespace-nowrap">{ml.label}</span>}
                </div>
              );
            })}
          </div>
        )}

        {/* grid */}
        <div className={`flex ${gap} relative`} style={{ paddingLeft: compact ? 0 : '28px' }}>

          {/* day-of-week labels */}
          {!compact && (
            <div className={`absolute left-0 top-0 flex flex-col ${gap}`}>
              {DAY_LABELS.map((lbl, i) => (
                <div key={i} className={`${cellSize} flex items-center`}>
                  <span className="text-[8px] text-zinc-600 font-mono">{lbl}</span>
                </div>
              ))}
            </div>
          )}

          {/* week columns */}
          {columns.map((col, ci) => (
            <div key={ci} className={`flex flex-col ${gap}`}>
              {col.map((day, di) => {
                const key   = toKey(day);
                const count = activityData[key]?.attempted || 0;
                const level = levelFor(count);
                return (
                  <div
                    key={di}
                    className={`${cellSize} rounded-[3px] cursor-default transition-transform duration-100 hover:scale-125 ${CELL_COLORS[level]}`}
                    onMouseEnter={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const parentRect = e.currentTarget.closest('.relative')?.getBoundingClientRect() || { left: 0, top: 0 };
                      setTooltip({
                        day,
                        pos: {
                          x: rect.left - parentRect.left + rect.width / 2,
                          y: rect.top  - parentRect.top,
                        },
                      });
                    }}
                    onMouseLeave={() => setTooltip({ day: null, pos: { x: 0, y: 0 } })}
                  />
                );
              })}
            </div>
          ))}
        </div>

        {/* floating tooltip */}
        {!compact && tooltip.day && (
          <Tooltip day={tooltip.day} data={activityData} pos={tooltip.pos} />
        )}
      </div>

      {/* ── legend ── */}
      {!compact && (
        <div className="flex items-center gap-2 justify-end">
          <span className="text-[9px] text-zinc-600 font-mono uppercase">Less</span>
          {CELL_COLORS.map((cls, i) => (
            <div key={i} className={`w-3 h-3 rounded-[2px] ${cls}`} />
          ))}
          <span className="text-[9px] text-zinc-600 font-mono uppercase">More</span>
        </div>
      )}

      {/* ── compact streak badge ── */}
      {compact && stats.streak > 0 && (
        <div className="flex items-center gap-1.5">
          <span className="text-amber-400 text-[10px] font-black font-mono">🔥 {stats.streak}d streak</span>
        </div>
      )}
    </div>
  );
}
