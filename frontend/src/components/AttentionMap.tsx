'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Cpu, Compass } from 'lucide-react';

interface Props {
  height?: number;
}

const LAG_LABELS = ['T-24h', 'T-18h', 'T-12h', 'T-6h', 'T-3h', 'T-1h'];

// Simulated Attention Weights Matrix (highly correlated to diurnal/daily cycles)
const ATTN_MATRIX = [
  [0.85, 0.12, 0.05, 0.22, 0.15, 0.44], // T-24h has strong self-correlation (diurnal cycle)
  [0.10, 0.62, 0.18, 0.09, 0.25, 0.11],
  [0.08, 0.15, 0.74, 0.12, 0.19, 0.31], // T-12h correlates
  [0.18, 0.09, 0.11, 0.69, 0.35, 0.58],
  [0.12, 0.21, 0.25, 0.41, 0.81, 0.62],
  [0.38, 0.15, 0.28, 0.55, 0.64, 0.95]  // Recent T-1h attention is highest
];

export default function AttentionMap({ height = 250 }: Props) {
  const [hoveredCell, setHoveredCell] = useState<{ r: number; c: number; val: number } | null>(null);

  const getHeatColor = (val: number) => {
    // Opacity mapped to attention weight: higher = glowing amber/orange
    if (val < 0.15) return 'rgba(245, 158, 11, 0.06)';
    if (val < 0.35) return 'rgba(245, 158, 11, 0.2)';
    if (val < 0.65) return 'rgba(245, 158, 11, 0.5)';
    return 'rgba(245, 158, 11, 0.85)';
  };

  return (
    <div className="w-full flex flex-col gap-5 p-4 bg-slate-950/40 rounded-xl border border-white/5" style={{ minHeight: height }}>
      <div className="flex justify-between items-center border-b border-white/5 pb-2">
        <span className="text-xs font-mono uppercase tracking-widest text-slate-400">Temporal Transformer Attention Weights</span>
        <span className="text-[10px] font-mono text-amber-400">Multi-Head Self Attention</span>
      </div>

      <div className="grid md:grid-cols-2 gap-6 items-center">
        
        {/* Attention Matrix Grid */}
        <div className="flex flex-col items-center">
          <div className="relative p-3 bg-[#04060f] rounded-lg border border-white/5 w-fit">
            
            {/* Column labels */}
            <div className="flex pl-10 mb-1">
              {LAG_LABELS.map((lbl, idx) => (
                <div key={idx} className="w-8 text-center text-[8px] font-mono text-slate-500">
                  {lbl}
                </div>
              ))}
            </div>

            <div className="flex">
              {/* Row labels */}
              <div className="flex flex-col justify-around pr-2 text-right">
                {LAG_LABELS.map((lbl, idx) => (
                  <div key={idx} className="h-8 flex items-center justify-end text-[8px] font-mono text-slate-500">
                    {lbl}
                  </div>
                ))}
              </div>

              {/* Matrix cells */}
              <div className="grid grid-cols-6 gap-1">
                {ATTN_MATRIX.map((row, rIdx) => 
                  row.map((val, cIdx) => (
                    <div
                      key={`${rIdx}-${cIdx}`}
                      onMouseEnter={() => setHoveredCell({ r: rIdx, c: cIdx, val })}
                      onMouseLeave={() => setHoveredCell(null)}
                      className="w-8 h-8 rounded border border-amber-500/10 cursor-crosshair transition-all hover:scale-105 hover:border-amber-400 flex items-center justify-center"
                      style={{ backgroundColor: getHeatColor(val) }}
                    >
                      {val > 0.6 && (
                        <span className="text-[7px] font-mono text-white font-semibold">
                          {val.toFixed(2)}
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        </div>

        {/* Diagnostic Metadata & Info */}
        <div className="flex flex-col gap-4">
          
          {/* Hover Status */}
          <div className="p-3 bg-slate-900/50 rounded border border-white/5 h-[65px] flex flex-col justify-center">
            {hoveredCell ? (
              <div className="text-xs font-mono text-slate-300">
                Connection: <span className="text-amber-400">{LAG_LABELS[hoveredCell.r]}</span> → <span className="text-amber-400">{LAG_LABELS[hoveredCell.c]}</span>
                <div className="text-[10px] text-slate-500 mt-0.5">Attention Weight Score: {hoveredCell.val.toFixed(4)}</div>
              </div>
            ) : (
              <div className="text-xs text-slate-500 font-mono italic">
                Hover over matrix cells to inspect weight projections
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2.5 text-xs text-slate-400">
            <div className="flex items-center gap-2 text-white font-semibold">
              <Calendar className="w-4 h-4 text-amber-500" />
              <span>Multi-Scale Temporal Lags</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              <strong>T-24h Diurnal Resonator:</strong> High attention (0.85) at the 24-hour lag confirms the model aligns today's morning rush-hour impact directly to yesterday's morning weather and commute baseline.
            </p>
          </div>

        </div>

      </div>
    </div>
  );
}
