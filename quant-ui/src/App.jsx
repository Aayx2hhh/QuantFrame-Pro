import { useState, useEffect, useMemo, useRef } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import mermaid from 'mermaid'
import 'katex/dist/katex.min.css'
import Simulator from './Simulator'
import Heatmap from './Heatmap'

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

export default function App() {
  const [activeTab, setActiveTab] = useState('interview')
  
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
    setHistory(history.map(item => item.id === id ? { ...item, completed: !item.completed } : item))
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
        </div>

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
        {activeTab === 'simulator' ? <Simulator /> : activeTab === 'heatmap' ? <Heatmap /> : (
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
                    <button 
                      onClick={() => setShowDesiredModal(true)}
                      className="w-full mt-auto bg-blue-900/20 hover:bg-blue-900/40 border border-blue-800/50 text-blue-400 font-bold py-3 rounded-lg text-[10px] uppercase tracking-widest transition-all cursor-pointer"
                    >
                      Reveal Answer & Flowchart
                    </button>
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