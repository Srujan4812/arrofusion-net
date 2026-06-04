'use client';

import React, { useMemo } from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { AlertCircle, ArrowUpRight, TrendingUp, Bell, CheckCircle } from 'lucide-react';

interface Props {
  processedData?: any;
}

export default function Dashboard({ processedData }: Props) {
  
  // Extrapolate forecast values from backend or simulated outputs
  const forecastData = useMemo(() => {
    if (processedData?.forecasts) {
      return processedData.forecasts.map((val: number, idx: number) => ({
        hour: `H+${idx + 1}`,
        PM25: Math.round(val),
        Baseline: Math.round(val * 0.9 + Math.sin(idx) * 8)
      }));
    }

    // Default simulated forecast trend for display
    const data = [];
    let base = 268;
    for (let i = 0; i < 24; i++) {
      base = base - 4.5 * Math.sin(i / 4) + (Math.random() - 0.5) * 5;
      data.push({
        hour: `H+${i + 1}`,
        PM25: Math.round(base),
        Baseline: Math.round(base * 0.95)
      });
    }
    return data;
  }, [processedData]);

  // Horizon metrics card data
  const horizons = useMemo(() => {
    if (processedData?.prediction_horizons) {
      return processedData.prediction_horizons;
    }
    return {
      "1h": 255.4,
      "6h": 220.1,
      "24h": 185.7,
      "7d": [180.2, 175.5, 168.1, 155.0, 142.5, 138.0, 132.4]
    };
  }, [processedData]);

  const stations = useMemo(() => {
    if (processedData?.station_scores) {
      return processedData.station_scores.map((st: any) => {
        let color = 'text-green-400 border-green-500/25 bg-green-950/10';
        if (st.status === 'Moderate') color = 'text-yellow-400 border-yellow-500/25 bg-yellow-950/10';
        if (st.status === 'Poor') color = 'text-orange-400 border-orange-500/25 bg-orange-950/10';
        if (st.status === 'Severe') color = 'text-red-400 border-red-500/25 bg-red-950/10';
        
        return {
          name: st.name,
          aqi: st.aqi,
          status: st.status,
          color: color
        };
      });
    }

    return [
      { name: 'Delhi NCR', aqi: 268, status: 'Severe', color: 'text-red-400 border-red-500/25 bg-red-950/10' },
      { name: 'Noida', aqi: 194, status: 'Poor', color: 'text-orange-400 border-orange-500/25 bg-orange-950/10' },
      { name: 'Gurugram', aqi: 210, status: 'Poor', color: 'text-orange-400 border-orange-500/25 bg-orange-950/10' },
      { name: 'Ghaziabad', aqi: 225, status: 'Poor', color: 'text-orange-400 border-orange-500/25 bg-orange-950/10' },
      { name: 'Faridabad', aqi: 185, status: 'Moderate', color: 'text-yellow-400 border-yellow-500/25 bg-yellow-950/10' }
    ];
  }, [processedData]);

  return (
    <div className="w-full flex flex-col gap-6">
      
      {/* Station AQI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {stations.map((st: any, i: number) => (
          <div key={i} className={`p-4 rounded-xl border ${st.color} flex flex-col gap-1.5`}>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">{st.name}</span>
            <div className="flex justify-between items-baseline">
              <span className="text-2xl font-bold tracking-tight">{st.aqi}</span>
              <span className="text-[9px] font-mono uppercase tracking-widest text-slate-500">PM2.5</span>
            </div>
            <div className="flex items-center gap-1 mt-1 text-[10px] font-semibold uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
              {st.status}
            </div>
          </div>
        ))}
      </div>

      {/* Main forecast charts & metrics */}
      <div className="grid md:grid-cols-3 gap-6">
        
        {/* Forecast Area Chart */}
        <div className="md:col-span-2 p-5 bg-slate-950/40 border border-white/5 rounded-xl flex flex-col gap-4">
          <div className="flex justify-between items-center border-b border-white/5 pb-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-400" />
              <span className="text-xs font-mono uppercase tracking-widest text-slate-300">24-Hour PM2.5 Forecast Curve</span>
            </div>
            <span className="text-[10px] font-mono text-slate-500">Interval: Hourly</span>
          </div>

          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer>
              <AreaChart data={forecastData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                <defs>
                  <linearGradient id="colorPm" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" />
                <XAxis dataKey="hour" stroke="#475569" fontSize={9} />
                <YAxis stroke="#475569" fontSize={9} />
                <Tooltip 
                  contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px' }}
                  labelStyle={{ fontSize: '10px', color: '#64748b' }}
                  itemStyle={{ fontSize: '11px', color: '#fff' }}
                />
                <Area type="monotone" dataKey="PM25" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorPm)" />
                <Area type="monotone" dataKey="Baseline" stroke="#8b5cf6" strokeWidth={1} strokeDasharray="3 3" fill="none" opacity={0.4} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Prediction Horizons & Action Alerts */}
        <div className="flex flex-col gap-4">
          
          {/* Prediction Horizons */}
          <div className="p-4 bg-slate-950/40 border border-white/5 rounded-xl flex flex-col gap-3">
            <span className="text-xs font-mono uppercase tracking-widest text-slate-400">Prediction Horizons</span>
            <div className="flex flex-col gap-2">
              
              <div className="flex justify-between items-center p-2 rounded bg-slate-900/50 border border-white/5">
                <span className="text-[11px] font-mono text-slate-400">1 Hour Horizon:</span>
                <span className="text-xs font-mono text-cyan-400 font-bold">
                  {typeof horizons["1h"] === 'number' ? horizons["1h"].toFixed(1) : horizons["1h"]} µg/m³
                </span>
              </div>
              
              <div className="flex justify-between items-center p-2 rounded bg-slate-900/50 border border-white/5">
                <span className="text-[11px] font-mono text-slate-400">6 Hour Horizon:</span>
                <span className="text-xs font-mono text-indigo-400 font-bold">
                  {typeof horizons["6h"] === 'number' ? horizons["6h"].toFixed(1) : horizons["6h"]} µg/m³
                </span>
              </div>

              <div className="flex justify-between items-center p-2 rounded bg-slate-900/50 border border-white/5">
                <span className="text-[11px] font-mono text-slate-400">24 Hour Horizon:</span>
                <span className="text-xs font-mono text-yellow-400 font-bold">
                  {typeof horizons["24h"] === 'number' ? horizons["24h"].toFixed(1) : horizons["24h"]} µg/m³
                </span>
              </div>

              <div className="flex justify-between items-center p-2 rounded bg-slate-900/50 border border-white/5">
                <span className="text-[11px] font-mono text-slate-400">7 Day Horizon (Avg):</span>
                <span className="text-xs font-mono text-violet-400 font-bold">
                  {Array.isArray(horizons["7d"]) ? Math.round(horizons["7d"].reduce((a,b)=>a+b,0)/7) : '154'} µg/m³
                </span>
              </div>

            </div>
          </div>

          {/* Action Alerts */}
          <div className="p-4 bg-red-950/10 border border-red-500/20 rounded-xl flex flex-col gap-2">
            <div className="flex items-center gap-2 text-red-400 font-bold text-xs">
              <AlertCircle className="w-4 h-4" />
              <span>Early Warning Alerts</span>
            </div>
            <p className="text-[10px] text-slate-400 leading-relaxed">
              Model predicts PM2.5 levels to hover above <strong>180 µg/m³</strong> (Poor/Severe) for the next 18 hours due to NW-wind stubble fire propagation.
            </p>
            <div className="text-[9px] font-mono text-red-400/80 bg-red-950/20 p-2 rounded border border-red-500/10 mt-1">
              • RECOMMENDATION: Restrict diesel generator grids & suggest N95 mask mandates in Delhi.
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
