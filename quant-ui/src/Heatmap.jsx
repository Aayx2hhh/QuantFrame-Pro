import React, { useState, useEffect, useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const getColorClass = (change) => {
  if (change >= 3) return 'bg-green-500 text-white';
  if (change > 0) return 'bg-green-800 text-green-100';
  if (change <= -3) return 'bg-red-600 text-white';
  if (change < 0) return 'bg-red-900 text-red-100';
  return 'bg-zinc-700 text-white';
};

export default function Heatmap() {
  const [stocks, setStocks] = useState([]);
  const [filter, setFilter] = useState('All');
  const [selectedStock, setSelectedStock] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  
  const timerRef = useRef(null);

  const fetchLiveMarketData = async () => {
    setLoading(true);
    try {
      const response = await fetch("http://localhost:8000/api/market-data");
      const data = await response.json();
      setStocks(data);
      setLastUpdated(new Date().toLocaleTimeString());
      
      // If a stock is currently selected, update its data in the modal too
      if (selectedStock) {
        const updatedSelected = data.find(s => s.ticker === selectedStock.ticker);
        if (updatedSelected) setSelectedStock(updatedSelected);
      }
    } catch (error) {
      console.error("Error fetching live market data:", error);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchLiveMarketData();
    timerRef.current = setInterval(fetchLiveMarketData, 30000); 
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const filteredStocks = filter === 'All' ? stocks : stocks.filter(s => s.sector === filter);

  return (
    <div className="flex flex-col h-full space-y-6 relative">
      {/* HEADER */}
      <div className="flex justify-between items-center border-b border-zinc-800 pb-4">
        <div className="flex flex-col">
          <div className="flex items-center gap-4">
            <h2 className="text-2xl font-bold text-white tracking-tighter">LIVE TERMINAL HEATMAP</h2>
            {loading && <span className="text-blue-400 text-xs font-mono animate-pulse uppercase tracking-tighter">Syncing...</span>}
          </div>
          {lastUpdated && (
            <span className="text-[10px] text-zinc-500 font-mono italic">FEED ACTIVE • LAST TICK: {lastUpdated}</span>
          )}
        </div>
        
        <div className="flex gap-4 items-center">
          <select 
            value={filter} 
            onChange={(e) => setFilter(e.target.value)}
            className="bg-zinc-900 border border-zinc-700 text-sm text-white rounded px-3 py-1 outline-none cursor-pointer"
          >
            <option value="All">All Sectors</option>
            <option value="Technology">Technology</option>
            <option value="Financials">Financials</option>
            <option value="Healthcare">Healthcare</option>
            <option value="Consumer">Consumer</option>
          </select>
          <button 
            onClick={fetchLiveMarketData}
            disabled={loading}
            className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 px-3 py-1 rounded text-xs text-white font-mono transition-colors cursor-pointer disabled:opacity-50"
          >
            SYNC
          </button>
        </div>
      </div>

      {/* HEATMAP GRID */}
      <div className="flex-1 bg-[#050505] border border-zinc-800 p-4 rounded-lg shadow-inner overflow-y-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
          {filteredStocks.map((stock) => (
            <div 
              key={stock.ticker}
              onClick={() => setSelectedStock(stock)}
              className={`${getColorClass(stock.change)} p-4 rounded-md flex flex-col justify-between cursor-pointer transform transition-all duration-200 hover:scale-[1.03] hover:brightness-110 active:scale-95`}
              style={{ minHeight: `${100 + stock.weight * 4}px` }} 
            >
              <span className="font-black text-xl tracking-tighter">{stock.ticker}</span>
              <span className="font-mono font-bold text-sm text-right">
                {stock.change > 0 ? '▲' : '▼'} {Math.abs(stock.change).toFixed(2)}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* MODAL WITH LIVE GRAPH */}
      {selectedStock && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md rounded-lg p-6">
          <div className="bg-[#0a0a0a] border border-zinc-700 w-[500px] rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            
            <div className={`p-8 ${getColorClass(selectedStock.change)} border-b border-white/10`}>
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-4xl font-black tracking-tighter leading-none">{selectedStock.ticker}</h3>
                  <p className="text-xs mt-1 uppercase font-bold opacity-80">{selectedStock.name}</p>
                </div>
                <div className="text-right">
                  <span className="text-3xl font-mono font-black">
                    {selectedStock.change > 0 ? '+' : ''}{selectedStock.change.toFixed(2)}%
                  </span>
                </div>
              </div>
            </div>

            <div className="p-8 space-y-6 bg-zinc-950/50">
              {/* HISTORICAL CHART */}
              <div className="h-44 w-full bg-black/40 border border-zinc-800 rounded-xl p-4">
                <p className="text-[10px] text-zinc-500 uppercase font-black mb-4 tracking-widest text-center">7-Day Price Action</p>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={selectedStock.history}>
                    <XAxis dataKey="date" hide />
                    <YAxis domain={['auto', 'auto']} hide />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#000', border: '1px solid #333', borderRadius: '4px', fontSize: '10px' }}
                      itemStyle={{ color: '#fff' }}
                      labelStyle={{ display: 'none' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="price" 
                      stroke={selectedStock.change >= 0 ? "#4ade80" : "#f87171"} 
                      strokeWidth={3} 
                      dot={{ r: 3, fill: '#fff', strokeWidth: 0 }} 
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* STATS GRID */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-zinc-900/50 border border-zinc-800 p-4 rounded-lg">
                  <p className="text-[10px] text-zinc-500 uppercase font-black mb-1">Market Cap</p>
                  <p className="text-lg font-bold text-white font-mono">{selectedStock.cap}</p>
                </div>
                <div className="bg-zinc-900/50 border border-zinc-800 p-4 rounded-lg">
                  <p className="text-[10px] text-zinc-500 uppercase font-black mb-1">24H Volume</p>
                  <p className="text-lg font-bold text-white font-mono">{selectedStock.vol}</p>
                </div>
              </div>

              <button 
                onClick={() => setSelectedStock(null)}
                className="w-full bg-white text-black hover:bg-zinc-200 font-black py-4 rounded-xl transition-all uppercase text-xs tracking-widest cursor-pointer shadow-lg"
              >
                Close Terminal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}