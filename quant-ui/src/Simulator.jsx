import React, { useState, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceDot } from 'recharts';

// --- BLACK-SCHOLES MATH ENGINE ---
const normPDF = (x) => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
const normCDF = (x) => {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp(-x * x / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1 - p : p;
};

const calculateBS = (S, K, T, v, r) => {
  if (T <= 0) return { call: Math.max(0, S - K), put: Math.max(0, K - S), delta: S > K ? 1 : 0, gamma: 0, theta: 0, vega: 0 };
  
  const d1 = (Math.log(S / K) + (r + v * v / 2) * T) / (v * Math.sqrt(T));
  const d2 = d1 - v * Math.sqrt(T);
  
  const call = S * normCDF(d1) - K * Math.exp(-r * T) * normCDF(d2);
  const put = K * Math.exp(-r * T) * normCDF(-d2) - S * normCDF(-d1);
  const delta = normCDF(d1);
  const gamma = normPDF(d1) / (S * v * Math.sqrt(T));
  const theta = (-S * normPDF(d1) * v / (2 * Math.sqrt(T)) - r * K * Math.exp(-r * T) * normCDF(d2)) / 365;
  const vega = (S * normPDF(d1) * Math.sqrt(T)) / 100;

  return { call, put, delta, gamma, theta, vega };
};

export default function Simulator() {
  const [S, setS] = useState(100);
  const [K, setK] = useState(100);
  const [v, setV] = useState(0.20);
  const [T, setT] = useState(1.0);
  const [r, setR] = useState(0.05);

  const metrics = calculateBS(S, K, T, v, r);

  // Generate data for the chart (Option Price vs Stock Price)
  const chartData = useMemo(() => {
    const data = [];
    for (let i = 50; i <= 150; i += 2) {
      data.push({ price: i, CallValue: calculateBS(i, K, T, v, r).call });
    }
    return data;
  }, [K, T, v, r]);

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex justify-between items-center border-b border-zinc-800 pb-4">
        <h2 className="text-2xl font-bold text-white">Black-Scholes Options Pricing & Greeks</h2>
        <span className="bg-blue-900 border border-blue-700 px-3 py-1 rounded text-xs text-blue-400 font-mono">REAL-TIME ENGINE</span>
      </div>

      {/* METRICS GRID */}
      <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
        {[
          { label: 'Call Price', val: `$${metrics.call.toFixed(2)}`, color: 'text-green-400' },
          { label: 'Put Price', val: `$${metrics.put.toFixed(2)}`, color: 'text-red-400' },
          { label: 'Delta (Δ)', val: metrics.delta.toFixed(4) },
          { label: 'Gamma (Γ)', val: metrics.gamma.toFixed(4) },
          { label: 'Theta (Θ)', val: metrics.theta.toFixed(4) },
          { label: 'Vega (ν)', val: metrics.vega.toFixed(4) }
        ].map((m, i) => (
          <div key={i} className="bg-[#0a0a0a] border border-zinc-800 p-4 rounded-lg flex flex-col items-center justify-center">
            <span className="text-xs text-zinc-500 font-mono mb-1">{m.label}</span>
            <span className={`text-xl font-bold ${m.color || 'text-white'}`}>{m.val}</span>
          </div>
        ))}
      </div>

      <div className="flex gap-8 flex-1">
        {/* CONTROLS */}
        <div className="w-80 bg-[#0a0a0a] border border-zinc-800 p-6 rounded-lg shadow-sm flex flex-col space-y-6">
          <h3 className="text-sm font-semibold text-white border-b border-zinc-800 pb-2">Market Parameters</h3>
          
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1"><span className="text-zinc-400">Stock Price (S)</span><span className="text-white">${S}</span></div>
              <input type="range" min="50" max="150" step="1" value={S} onChange={e => setS(Number(e.target.value))} className="w-full accent-blue-500" />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1"><span className="text-zinc-400">Strike Price (K)</span><span className="text-white">${K}</span></div>
              <input type="range" min="50" max="150" step="1" value={K} onChange={e => setK(Number(e.target.value))} className="w-full accent-blue-500" />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1"><span className="text-zinc-400">Volatility (σ)</span><span className="text-white">{(v*100).toFixed(0)}%</span></div>
              <input type="range" min="0.01" max="1.0" step="0.01" value={v} onChange={e => setV(Number(e.target.value))} className="w-full accent-blue-500" />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1"><span className="text-zinc-400">Time to Maturity (T)</span><span className="text-white">{T.toFixed(2)} Yrs</span></div>
              <input type="range" min="0.01" max="2.0" step="0.01" value={T} onChange={e => setT(Number(e.target.value))} className="w-full accent-blue-500" />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1"><span className="text-zinc-400">Risk-Free Rate (r)</span><span className="text-white">{(r*100).toFixed(1)}%</span></div>
              <input type="range" min="0.0" max="0.2" step="0.01" value={r} onChange={e => setR(Number(e.target.value))} className="w-full accent-blue-500" />
            </div>
          </div>
        </div>

        {/* CHART */}
        <div className="flex-1 bg-[#0a0a0a] border border-zinc-800 p-6 rounded-lg shadow-sm">
          <h3 className="text-sm font-semibold text-white mb-6">Call Price vs. Underlying Asset</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="price" stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} domain={['dataMin', 'dataMax']} type="number" />
                <YAxis stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} tickFormatter={val => `$${val}`} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '8px' }}
                  itemStyle={{ color: '#60a5fa' }}
                  labelStyle={{ color: '#a1a1aa' }}
                  formatter={(value) => [`$${value.toFixed(2)}`, 'Call Price']}
                  labelFormatter={(label) => `Stock: $${label}`}
                />
                <Line type="monotone" dataKey="CallValue" stroke="#3b82f6" strokeWidth={3} dot={false} />
                {/* Highlights the current stock price on the curve */}
                <ReferenceDot x={S} y={metrics.call} r={6} fill="#10b981" stroke="#050505" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}