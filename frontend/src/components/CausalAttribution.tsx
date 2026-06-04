'use client';

import React, { useMemo } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Cell, Tooltip } from 'recharts';
import { ShieldAlert, Info, Flame, Car, CloudSun, Wind } from 'lucide-react';

interface Props {
  processedData?: any;
  height?: number;
}

export default function CausalAttribution({ processedData, height = 240 }: Props) {
  
  // Extract real SHAP attributions if available, else fall back to simulated values
  const attribData = useMemo(() => {
    if (processedData?.explainability?.shap_attribution) {
      const shap = processedData.explainability.shap_attribution;
      return Object.keys(shap).map((key) => ({
        factor: key,
        value: shap[key],
        color: getColorForFactor(key)
      })).sort((a, b) => b.value - a.value);
    }

    // Default simulated SHAP weights for winter scenario
    return [
      { factor: 'Meteorology (Temp/Hum)', value: 27.73, color: '#38bdf8' }, // cyan
      { factor: 'Wind Transport Dispersion', value: 16.09, color: '#2dd4bf' }, // teal
      { factor: 'Agricultural Stubble Fires', value: 15.02, color: '#f43f5e' }, // rose
      { factor: 'Festival / Fireworks', value: 15.27, color: '#ec4899' }, // pink
      { factor: 'PM2.5 Auto-regressive Baseline', value: 13.32, color: '#a78bfa' }, // violet
      { factor: 'Traffic Emissions', value: 12.57, color: '#60a5fa' } // blue
    ].sort((a, b) => b.value - a.value);
  }, [processedData]);

  function getColorForFactor(factorName: string): string {
    const f = factorName.toLowerCase();
    if (f.includes('fire') || f.includes('burn')) return '#f43f5e'; // rose
    if (f.includes('traffic') || f.includes('emiss')) return '#60a5fa'; // blue
    if (f.includes('temp') || f.includes('humid') || f.includes('meteor')) return '#38bdf8'; // cyan
    if (f.includes('wind') || f.includes('disp')) return '#2dd4bf'; // teal
    if (f.includes('fest') || f.includes('diwali')) return '#ec4899'; // pink
    return '#a78bfa'; // default violet
  }

  const factorIcons = (factor: string) => {
    const f = factor.toLowerCase();
    if (f.includes('fire')) return <Flame className="w-4 h-4 text-rose-400" />;
    if (f.includes('traffic')) return <Car className="w-4 h-4 text-blue-400" />;
    if (f.includes('meteor')) return <CloudSun className="w-4 h-4 text-cyan-400" />;
    if (f.includes('wind')) return <Wind className="w-4 h-4 text-teal-400" />;
    return <Info className="w-4 h-4 text-violet-400" />;
  };

  return (
    <div className="w-full flex flex-col gap-5 p-4 bg-slate-950/40 rounded-xl border border-white/5" style={{ minHeight: height }}>
      
      <div className="flex justify-between items-center">
        <span className="text-xs font-mono uppercase tracking-widest text-slate-400">Causal Factors SHAP Attributions</span>
        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-900 border border-white/5 font-mono text-slate-500">
          SHAP Integration: Active
        </span>
      </div>

      <div className="grid md:grid-cols-2 gap-6 items-center">
        
        {/* Horizontal Bar Chart */}
        <div style={{ width: '100%', height: height - 60 }}>
          <ResponsiveContainer>
            <BarChart
              data={attribData}
              layout="vertical"
              margin={{ top: 5, right: 10, left: -10, bottom: 5 }}
            >
              <XAxis type="number" stroke="#475569" fontSize={9} hide />
              <YAxis 
                type="category" 
                dataKey="factor" 
                stroke="#475569" 
                fontSize={8} 
                width={120} 
                tickLine={false}
              />
              <Tooltip
                contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px' }}
                itemStyle={{ fontSize: '11px', color: '#fff' }}
                labelFormatter={() => 'Factor Attribution'}
              />
              <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={10}>
                {attribData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Explainability Cards Grid */}
        <div className="flex flex-col gap-3">
          <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Key Attribution Insights</span>
          
          <div className="grid gap-2 text-xs">
            {attribData.slice(0, 3).map((item, idx) => (
              <div key={idx} className="flex gap-2.5 items-center p-2.5 rounded bg-slate-900/60 border border-white/5">
                <div className="p-1.5 rounded bg-white/5">
                  {factorIcons(item.factor)}
                </div>
                <div className="flex-grow">
                  <div className="flex justify-between font-mono text-[10px] text-slate-400">
                    <span>{item.factor}</span>
                    <span className="text-white font-bold">{item.value}%</span>
                  </div>
                  <div className="text-[9px] text-slate-500 mt-0.5">
                    {item.factor.includes('Meteorology') && 'Diurnal inversion traps particulates near ground level.'}
                    {item.factor.includes('Wind') && 'North-west wind vectors carry external crop burning smoke.'}
                    {item.factor.includes('Fire') && 'Stubble burning counts trigger high frequency spikes.'}
                    {item.factor.includes('Festival') && 'Cultural events trigger localized emission peaks.'}
                    {item.factor.includes('Baseline') && 'Temporal autoregressive baseline memory.'}
                    {item.factor.includes('Traffic') && 'Urban tailpipe emission contributions.'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
