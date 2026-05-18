import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import mermaid from 'mermaid'
import 'katex/dist/katex.min.css'
import Simulator from './Simulator'
import Heatmap from './Heatmap'
import ActivityHeatmap from './ActivityHeatmap'
import CommandPalette from './CommandPalette'
import ConceptGraph from './ConceptGraph'
import QuestionBank from './QuestionBank'

// --- MERMAID RENDERER (GRACEFUL FAIL VERSION) ---
const Mermaid = ({ chart }) => {
  const containerRef = useRef(null)
  const [hasError, setHasError] = useState(false)
  const [rawChart, setRawChart] = useState("")

  useEffect(() => {
    if (!chart) return;

    // Clean the code and save it for the fallback text view
    const cleanCode = chart.replace(/```mermaid/gi, '').replace(/```/g, '').trim()
    setRawChart(cleanCode)

    // Tell mermaid to stay quiet if it finds an error
    mermaid.initialize({ 
      startOnLoad: false, 
      theme: 'dark', 
      fontFamily: 'monospace',
      suppressErrorRendering: true 
    })
    
    try {
      mermaid.render(`mermaid-${Math.random().toString(36).substr(2, 9)}`, cleanCode)
        .then(({ svg }) => {
          if (containerRef.current) {
            containerRef.current.innerHTML = svg
            setHasError(false)
          }
        })
        .catch(err => {
          console.warn("Mermaid caught an AI syntax error. Falling back to text mode.")
          setHasError(true)
        })
    } catch (e) {
      setHasError(true)
    }
  }, [chart])

  // THE FIX: Print the raw logic steps if the visual graph fails!
  if (hasError) {
    return (
      <div className="my-6 p-4 bg-zinc-900 border border-red-900/50 rounded-xl shadow-inner">
        <span className="text-red-500 text-[10px] font-mono tracking-widest uppercase mb-3 block">
          ⚠️ Visual Graph Disabled (Syntax Error) // Raw Logic Steps:
        </span>
        <pre className="text-xs text-zinc-400 font-mono whitespace-pre-wrap overflow-x-auto">
          {rawChart}
        </pre>
      </div>
    )
  }

  return <div ref={containerRef} className="flex justify-center my-6 p-4 bg-zinc-950/50 border border-zinc-800 rounded-xl overflow-x-auto" />
}

// ── activity helpers ──────────────────────────────────────────────────────────
const ACTIVITY_KEY = 'qf_activity_v1'
const todayKey = () => new Date().toISOString().slice(0, 10)

function loadActivity() {
  try { return JSON.parse(localStorage.getItem(ACTIVITY_KEY) || '{}') } catch { return {} }
}

function saveActivity(data) {
  try { localStorage.setItem(ACTIVITY_KEY, JSON.stringify(data)) } catch {}
}

export default function App() {
  const [activeTab, setActiveTab] = useState('interview')
  const [cmdOpen, setCmdOpen] = useState(false)
  const [shareNotif, setShareNotif] = useState(false)
  
  // DYNAMIC CONTROLS
  const [firm, setFirm] = useState('J.P. Morgan')
  const [topic, setTopic] = useState('Stochastic Calculus')
  const [difficulty, setDifficulty] = useState('Senior')
  
  const [question, setQuestion] = useState('')
  const [desiredAnswer, setDesiredAnswer] = useState('') 
  const [showDesiredModal, setShowDesiredModal] = useState(false)
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState('')
  const [loading, setLoading] = useState(false)
  const [history, setHistory] = useState([])

  // ── activity tracking ──
  const [activityData, setActivityData] = useState(loadActivity)

  const stampActivity = useCallback((type) => {
    setActivityData(prev => {
      const key = todayKey()
      const day = prev[key] || { attempted: 0, completed: 0 }
      const updated = {
        ...prev,
        [key]: {
          attempted: type === 'attempted' ? day.attempted + 1 : day.attempted,
          completed: type === 'completed' ? day.completed + 1 : day.completed,
        }
      }
      saveActivity(updated)
      return updated
    })
  }, [])

  // ── Cmd+K keyboard shortcut ──
  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setCmdOpen(o => !o)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  // ── Decode ?share= URL param on mount ──
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      const raw = params.get('share')
      if (!raw) return
      const data = JSON.parse(decodeURIComponent(escape(atob(raw))))
      if (data.q) {
        setQuestion(data.q)
        setDesiredAnswer(data.s || '')
        if (data.firm)       setFirm(data.firm)
        if (data.topic)      setTopic(data.topic)
        if (data.difficulty) setDifficulty(data.difficulty)
        setActiveTab('interview')
        // Clear the URL param without reloading
        window.history.replaceState({}, '', window.location.pathname)
        setShareNotif(true)
        setTimeout(() => setShareNotif(false), 4000)
      }
    } catch {}
  }, [])

  const shareQuestion = () => {
    if (!question) return
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify({
      q: question, s: desiredAnswer, firm, topic, difficulty
    }))))
    const url = `${window.location.origin}${window.location.pathname}?share=${encoded}`
    navigator.clipboard.writeText(url)
    setShareNotif(true)
    setTimeout(() => setShareNotif(false), 2500)
  }

  const loadBankQuestion = (q) => {
    setQuestion(q.question)
    setDesiredAnswer(q.solution)
    setFirm(q.firm)
    setTopic(q.topic)
    setDifficulty(q.difficulty)
    setAnswer('')
    setFeedback('')
    setActiveTab('interview')
    stampActivity('attempted')
    const newEntry = {
      id: Date.now(),
      text: q.question.substring(0, 40) + '...',
      fullText: q.question,
      solution: q.solution,
      completed: false
    }
    setHistory(prev => [newEntry, ...prev])
  }

  const generateQuestion = async () => {
    // 1. CLEAR EVERYTHING IMMEDIATELY UPON CLICK
    setLoading(true)
    setQuestion('')          // Erases current question
    setDesiredAnswer('')     // Erases current solution
    setAnswer('')            // Erases your typed answer
    setFeedback('')          // Erases the feedback log
    setShowDesiredModal(false)
    
    try {
      const response = await fetch("http://localhost:8000/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firm, topic, difficulty })
      })
      const data = await response.json()
      
      setQuestion(data.question)
      setDesiredAnswer(data.solution)
      stampActivity('attempted')  // ← track today
      
      const newEntry = {
        id: Date.now(),
        text: data.question.substring(0, 40) + "...",
        fullText: data.question,
        solution: data.solution, 
        completed: false
      }
      setHistory([newEntry, ...history])
    } catch (error) {
      setQuestion("Error: Ensure your Python backend is running.")
    }
    setLoading(false)
  }

  const loadHistoryItem = (item) => {
    setQuestion(item.fullText)
    setDesiredAnswer(item.solution)
    setAnswer('')    
    setFeedback('')  
    setShowDesiredModal(false) 
  }

  const toggleComplete = (id) => {
    const item = history.find(i => i.id === id)
    const willComplete = item && !item.completed
    if (willComplete) stampActivity('completed')  // ← track completion
    setHistory(history.map(i => i.id === id ? { ...i, completed: !i.completed } : i))
  }

  const progress = useMemo(() => {
    if (history.length === 0) return 0
    const completed = history.filter(h => h.completed).length
    return Math.round((completed / history.length) * 100)
  }, [history])

  const submitAnswer = async () => {
    setLoading(true)
    try {
      const response = await fetch("http://localhost:8000/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firm, question, answer })
      })
      const data = await response.json()
      setFeedback(data.feedback)
    } catch (error) {
      setFeedback("Error: Could not reach the evaluation engine.")
    }
    setLoading(false)
  }

  return (
    <div className="flex h-screen bg-[#050505] text-zinc-300 font-sans relative">
      
      {/* SIDEBAR */}
      <div className="w-72 bg-[#0a0a0a] border-r border-zinc-800 p-6 flex flex-col z-10">
        <h1 className="text-xl font-bold text-white mb-8 tracking-tight">⬛ QuantFrame Pro</h1>
        
        <div className="flex flex-col space-y-2 mb-8 border-b border-zinc-800 pb-6">
          <button onClick={() => setActiveTab('interview')} className={`text-left px-3 py-2 rounded text-sm font-semibold transition-colors ${activeTab === 'interview' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}>📋 Interview Desk</button>
          <button onClick={() => setActiveTab('simulator')} className={`text-left px-3 py-2 rounded text-sm font-semibold transition-colors ${activeTab === 'simulator' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}>📈 Greeks Simulator</button>
          <button onClick={() => setActiveTab('heatmap')} className={`text-left px-3 py-2 rounded text-sm font-semibold transition-colors ${activeTab === 'heatmap' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}>📊 Market Heatmap</button>
          <button onClick={() => setActiveTab('activity')} className={`text-left px-3 py-2 rounded text-sm font-semibold transition-colors ${activeTab === 'activity' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}>🟩 Activity Tracker</button>
          <button onClick={() => setActiveTab('graph')} className={`text-left px-3 py-2 rounded text-sm font-semibold transition-colors ${activeTab === 'graph' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}>🕸️ Concept Graph</button>
          <button onClick={() => setActiveTab('bank')} className={`text-left px-3 py-2 rounded text-sm font-semibold transition-colors ${activeTab === 'bank' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}>🏦 Question Bank</button>
        </div>

        {/* Cmd+K hint */}
        <button onClick={() => setCmdOpen(true)} className="flex items-center justify-between w-full px-3 py-1.5 mb-2 rounded border border-zinc-800 bg-zinc-900/40 hover:bg-zinc-900 transition-colors cursor-pointer group">
          <span className="text-[9px] text-zinc-600 group-hover:text-zinc-400 font-mono uppercase tracking-widest">Command Palette</span>
          <kbd className="text-[8px] border border-zinc-700 rounded px-1.5 py-0.5 text-zinc-600 font-mono">⌘K</kbd>
        </button>

        {activeTab === 'interview' && (
          <div className="flex flex-col space-y-4">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-500">History & Progress</h3>
            <div className="space-y-2 max-h-40 overflow-y-auto pr-2">
              {history.map(item => (
                <div key={item.id} className="flex items-center gap-2 bg-zinc-900/50 p-2 rounded border border-zinc-800 hover:bg-zinc-800/80 transition-colors group">
                  <input type="checkbox" checked={item.completed} onChange={() => toggleComplete(item.id)} className="accent-green-500 cursor-pointer" />
                  <button onClick={() => loadHistoryItem(item)} className="text-[10px] text-left truncate text-zinc-400 group-hover:text-white flex-1 cursor-pointer outline-none">
                    {item.text}
                  </button>
                </div>
              ))}
            </div>

            {/* ── mini activity strip ── */}
            <div className="mt-2 pt-3 border-t border-zinc-800">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-2">Activity</h3>
              <ActivityHeatmap activityData={activityData} compact />
            </div>
          </div>
        )}

        {/* DYNAMIC DROPDOWNS */}
        <div className="mt-auto space-y-4 pt-6 border-t border-zinc-800">
          <div className="space-y-1">
            <label className="text-[9px] text-zinc-500 uppercase tracking-widest font-bold">Select Firm</label>
            <select value={firm} onChange={e => setFirm(e.target.value)} className="w-full bg-black border border-zinc-700 rounded p-2 text-xs text-white outline-none cursor-pointer hover:border-blue-500 transition-colors">
              <option>J.P. Morgan</option><option>Jane Street</option><option>Citadel</option><option>Two Sigma</option><option>Optiver</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[9px] text-zinc-500 uppercase tracking-widest font-bold">Select Topic</label>
            <select value={topic} onChange={e => setTopic(e.target.value)} className="w-full bg-black border border-zinc-700 rounded p-2 text-xs text-white outline-none cursor-pointer hover:border-blue-500 transition-colors">
              <option>Stochastic Calculus</option><option>Probability & Statistics</option><option>Linear Algebra</option><option>Machine Learning</option><option>Option Pricing</option><option>C++ & Low Latency</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[9px] text-zinc-500 uppercase tracking-widest font-bold">Select Difficulty</label>
            <select value={difficulty} onChange={e => setDifficulty(e.target.value)} className="w-full bg-black border border-zinc-700 rounded p-2 text-xs text-white outline-none cursor-pointer hover:border-blue-500 transition-colors">
              <option>Intern / New Grad</option><option>Mid-Level</option><option>Senior</option>
            </select>
          </div>
          <button onClick={generateQuestion} disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg text-xs transition-colors cursor-pointer shadow-lg disabled:opacity-50 mt-2">
            {loading ? "Compiling..." : "Generate Scenario"}
          </button>
        </div>
      </div>

      {/* MAIN WORKSPACE */}
      <div className="flex-1 flex flex-col p-10 overflow-y-auto z-10">
        {activeTab === 'simulator' ? <Simulator /> : activeTab === 'heatmap' ? <Heatmap />
          : activeTab === 'graph' ? (
            <ConceptGraph onSelectTopic={(t) => { setTopic(t); setActiveTab('interview') }} />
          )
          : activeTab === 'bank' ? (
            <QuestionBank onLoadQuestion={loadBankQuestion} />
          )
          : activeTab === 'activity' ? (
          <div className="flex flex-col gap-8">
            {/* ── page header ── */}
            <div className="flex justify-between items-end border-b border-zinc-800 pb-4">
              <div>
                <h2 className="text-2xl font-bold text-white tracking-tighter uppercase italic">Activity Tracker</h2>
                <span className="text-[10px] text-zinc-500 font-mono mt-1 uppercase block">Your QuantFrame Practice Calendar</span>
              </div>
              <button
                onClick={() => { if (window.confirm('Reset all activity data?')) { localStorage.removeItem('qf_activity_v1'); setActivityData({}) } }}
                className="text-[9px] text-zinc-600 hover:text-red-500 font-mono uppercase tracking-widest transition-colors cursor-pointer"
              >
                Reset
              </button>
            </div>

            {/* ── full heatmap ── */}
            <ActivityHeatmap activityData={activityData} />

            {/* ── recent days breakdown ── */}
            <div>
              <h3 className="text-[10px] text-zinc-500 font-black uppercase tracking-widest mb-3">Recent Days</h3>
              <div className="space-y-1.5">
                {Array.from({ length: 14 }, (_, i) => {
                  const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate() - i)
                  const key = d.toISOString().slice(0,10)
                  const entry = activityData[key] || { attempted: 0, completed: 0 }
                  const label = i === 0 ? 'Today' : i === 1 ? 'Yesterday' : d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
                  const pct = entry.attempted > 0 ? Math.round((entry.completed / entry.attempted) * 100) : 0
                  return (
                    <div key={key} className="flex items-center gap-3 group">
                      <span className="text-[10px] font-mono text-zinc-500 w-24 shrink-0">{label}</span>
                      <div className="flex-1 bg-zinc-900 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[9px] font-mono text-zinc-600 w-20 text-right shrink-0">
                        {entry.attempted > 0 ? `${entry.completed}/${entry.attempted} done` : '—'}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-8 bg-zinc-900/30 border border-zinc-800 p-4 rounded-xl">
               <div className="flex justify-between items-end mb-2">
                  <span className="text-[10px] font-black uppercase text-zinc-500">Global Mastery Progress</span>
                  <span className="text-xs font-mono text-green-400">{progress}%</span>
               </div>
               <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-green-500 h-full transition-all duration-500" style={{ width: `${progress}%` }}></div>
               </div>
            </div>

            <div className="flex justify-between items-center border-b border-zinc-800 pb-4 mb-8">
              <div className="flex flex-col">
                <h2 className="text-2xl font-bold text-white tracking-tighter uppercase italic">Interview Terminal</h2>
                <span className="text-[10px] text-zinc-500 font-mono mt-1 uppercase">
                  Current Session: {firm} | {difficulty} | {topic}
                </span>
              </div>
              <span className="bg-zinc-900 border border-zinc-700 px-3 py-1 rounded text-[10px] text-green-400 font-mono">ENCRYPTED FEED</span>
            </div>

            <div className="flex gap-8">
              <div className="flex-1 space-y-6">
                
                {/* QUESTION CARD */}
                <div className="bg-[#0a0a0a] border border-zinc-800 p-6 rounded-xl flex flex-col justify-between min-h-[250px] shadow-sm">
                  <div>
                    <h3 className="text-[10px] text-zinc-500 font-mono mb-4 uppercase">Prompt // {firm}</h3>
                    {question ? (
                      <div className="prose prose-invert max-w-none text-sm font-serif mb-8 leading-relaxed">
                        <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{question}</ReactMarkdown>
                      </div>
                    ) : (
                      // 2. DYNAMIC LOADING TEXT
                      <div className="text-zinc-600 italic text-sm mb-8 animate-pulse">
                        {loading ? `Compiling ${difficulty} scenario for ${firm}...` : "Awaiting market signal..."}
                      </div>
                    )}
                  </div>

                  {question && (
                    <div className="flex gap-2 mt-auto">
                      <button 
                        onClick={() => setShowDesiredModal(true)}
                        className="flex-1 bg-blue-900/20 hover:bg-blue-900/40 border border-blue-800/50 text-blue-400 font-bold py-3 rounded-lg text-[10px] uppercase tracking-widest transition-all cursor-pointer"
                      >
                        Reveal Answer & Flowchart
                      </button>
                      <button
                        onClick={shareQuestion}
                        title="Copy shareable link to clipboard"
                        className="px-4 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 font-bold py-3 rounded-lg text-[10px] transition-all cursor-pointer"
                      >
                        {shareNotif ? '✅' : '🔗'}
                      </button>
                    </div>
                  )}
                </div>

                <textarea 
                  value={answer} onChange={e => setAnswer(e.target.value)}
                  placeholder="Execute logic here..."
                  className="w-full h-48 bg-black border border-zinc-800 rounded-xl p-5 font-mono text-sm text-zinc-300 focus:border-blue-500 outline-none shadow-inner resize-none"
                />
                
                <button onClick={submitAnswer} disabled={loading || !question || !answer} className="w-full bg-white text-black hover:bg-zinc-200 font-black py-4 rounded-xl text-xs uppercase tracking-widest cursor-pointer shadow-lg disabled:opacity-50">
                  {loading ? "Analyzing..." : "Transmit Logic"}
                </button>
              </div>

              <div className="w-[380px]">
                <div className="bg-[#0a0a0a] border border-zinc-800 p-6 rounded-xl h-full min-h-[500px] shadow-sm">
                  <h3 className="text-[10px] font-bold text-white mb-4 border-b border-zinc-800 pb-2 uppercase tracking-widest">MD Feedback Log</h3>
                  <div className="prose prose-invert max-w-none text-sm leading-relaxed">
                    <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{feedback || "Awaiting submission..."}</ReactMarkdown>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* ── command palette ── */}
      {cmdOpen && (
        <CommandPalette
          onClose={() => setCmdOpen(false)}
          setActiveTab={setActiveTab}
          setTopic={setTopic}
          setFirm={setFirm}
          history={history}
          loadHistoryItem={loadHistoryItem}
        />
      )}

      {/* ── share notification toast ── */}
      {shareNotif && (
        <div className="fixed bottom-6 right-6 z-50 bg-zinc-900 border border-emerald-700 text-emerald-400 text-xs font-mono px-4 py-3 rounded-xl shadow-2xl animate-in slide-in-from-bottom-4 duration-300">
          🔗 Share link copied to clipboard!
        </div>
      )}

      {/* --- DESIRED ANSWER MODAL POPUP --- */}
      {showDesiredModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-8">
          <div className="bg-[#0a0a0a] border border-zinc-700 w-full max-w-5xl max-h-full overflow-y-auto rounded-2xl shadow-[0_0_50px_rgba(0,0,0,1)] animate-in fade-in zoom-in-95 duration-200">
            <div className="sticky top-0 bg-[#0a0a0a]/95 backdrop-blur border-b border-zinc-800 p-6 flex justify-between items-center z-10">
              <div>
                <h3 className="text-3xl font-black text-white tracking-tighter uppercase">Ideal Solution Model</h3>
                <p className="text-[10px] text-zinc-500 font-mono mt-1">Generated by {firm} Analytics Engine</p>
              </div>
              <button onClick={() => setShowDesiredModal(false)} className="bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-2 px-6 rounded-lg text-[10px] uppercase tracking-widest transition-colors cursor-pointer">
                Close Terminal
              </button>
            </div>
            <div className="p-8">
              <div className="prose prose-invert max-w-none text-base font-serif leading-relaxed">
                <ReactMarkdown 
                  remarkPlugins={[remarkMath]} 
                  rehypePlugins={[rehypeKatex]}
                  components={{
                    code({node, inline, className, children, ...props}) {
                      const match = /language-(\w+)/.exec(className || '')
                      if (!inline && match && match[1] === 'mermaid') {
                        return <Mermaid chart={String(children).replace(/\n$/, '')} />
                      }
                      return <code className={className} {...props}>{children}</code>
                    }
                  }}
                >
                  {desiredAnswer || "Solution data corrupted or missing."}
                </ReactMarkdown>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}