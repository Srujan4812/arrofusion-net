'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Layers, ThermometerSun, AlertTriangle } from 'lucide-react';

interface Props {
  height?: number;
}

// Generate simple grids [5x5] for scanning visualization
const generateSimulatedGrid = (centerVal: number, scale: number) => {
  const grid = [];
  const size = 5;
  const cx = 2;
  const cy = 2;
  for (let x = 0; x < size; x++) {
    const row = [];
    for (let y = 0; y < size; y++) {
      const dist = Math.hypot(x - cx, y - cy);
      // Gaussian fade from center + minor noise
      const val = centerVal * Math.exp(-dist / scale) + (Math.random() - 0.5) * 5;
      row.push(Math.max(10, Math.round(val)));
    }
    grid.push(row);
  }
  return grid;
};

export default function ConvLSTMVisualizer({ height = 250 }: Props) {
  const [scanIndex, setScanIndex] = useState({ x: 0, y: 0 });
  const [activeFrame, setActiveFrame] = useState(3); // default t-1h

  // Scan grid indices over time
  useEffect(() => {
    const timer = setInterval(() => {
      setScanIndex((prev) => {
        let nextY = prev.y + 1;
        let nextX = prev.x;
        if (nextY >= 4) {
          nextY = 0;
          nextX = (prev.x + 1) % 4;
        }
        return { x: nextX, y: nextY };
      });
    }, 450);
    return () => clearInterval(timer);
  }, []);

  const pastFrames = [
    { label: 'T - 24 h', grid: generateSimulatedGrid(140, 2.2) },
    { label: 'T - 12 h', grid: generateSimulatedGrid(180, 2.0) },
    { label: 'T - 6 h',  grid: generateSimulatedGrid(210, 1.8) },
    { label: 'T - 1 h',  grid: generateSimulatedGrid(268, 1.6) }
  ];

  const forecastFrames = [
    { label: 'T + 1 h',  grid: generateSimulatedGrid(255, 1.7) },
    { label: 'T + 6 h',  grid: generateSimulatedGrid(220, 1.9) },
    { label: 'T + 24 h', grid: generateSimulatedGrid(185, 2.2) },
    { label: 'T + 72 h', grid: generateSimulatedGrid(130, 2.5) }
  ];

  const getHeatmapColor = (val: number) => {
    if (val < 50) return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/20';
    if (val < 100) return 'bg-cyan-500/20 text-cyan-400 border-cyan-500/20';
    if (val < 180) return 'bg-yellow-500/25 text-yellow-400 border-yellow-500/25';
    if (val < 250) return 'bg-orange-500/30 text-orange-400 border-orange-500/30';
    return 'bg-rose-500/40 text-rose-400 border-rose-500/40';
  };

  return (
    <div className="w-full flex flex-col gap-6 p-4 bg-slate-950/40 rounded-xl border border-white/5" style={{ minHeight: height }}>
      
      {/* Visual Sequence Grid Layout */}
      <div className="grid md:grid-cols-2 gap-6">
        
        {/* Past frames */}
        <div className="flex flex-col gap-3">
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400">Past Spatiotemporal Sequence</span>
          <div className="grid grid-cols-4 gap-2">
            {pastFrames.map((frame, fIdx) => (
              <div 
                key={fIdx} 
                onClick={() => setActiveFrame(fIdx)}
                className={`p-2 rounded-lg border cursor-pointer transition-all ${
                  activeFrame === fIdx ? 'border-blue-500 bg-blue-950/10' : 'border-white/5 bg-slate-900/30'
                }`}
              >
                <div className="text-[10px] font-mono text-center text-slate-500 mb-1.5">{frame.label}</div>
                <div className="grid grid-cols-5 gap-0.5 w-full">
                  {frame.grid.flat().map((cell, cIdx) => (
                    <div 
                      key={cIdx} 
                      className={`aspect-square w-full rounded-sm border ${getHeatmapColor(cell)}`} 
                      style={{ fontSize: '6px' }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Forecast frames */}
        <div className="flex flex-col gap-3">
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400">Predicted Heatmap Propagation</span>
          <div className="grid grid-cols-4 gap-2">
            {forecastFrames.map((frame, fIdx) => (
              <div key={fIdx} className="p-2 rounded-lg border border-white/5 bg-slate-900/30">
                <div className="text-[10px] font-mono text-center text-slate-500 mb-1.5">{frame.label}</div>
                <div className="grid grid-cols-5 gap-0.5 w-full">
                  {frame.grid.flat().map((cell, cIdx) => (
                    <div 
                      key={cIdx} 
                      className={`aspect-square w-full rounded-sm border ${getHeatmapColor(cell)}`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* ConvLSTM Convolution Scanning Details */}
      <div className="grid md:grid-cols-3 gap-4 items-center bg-[#04060f] p-4 rounded-lg border border-white/5">
        
        {/* Active Frame Grid Preview with scanning overlay */}
        <div className="flex flex-col items-center gap-1.5">
          <span className="text-[10px] font-mono text-slate-500 uppercase">3x3 Conv Filter Scan</span>
          <div className="grid grid-cols-5 gap-1 p-2 bg-slate-900/80 rounded-lg relative overflow-hidden w-28 h-28 border border-white/5">
            {pastFrames[activeFrame].grid.flat().map((cell, cIdx) => {
              const x = Math.floor(cIdx / 5);
              const y = cIdx % 5;
              const isScanning = x >= scanIndex.x && x <= scanIndex.x + 1 && y >= scanIndex.y && y <= scanIndex.y + 1;
              return (
                <div 
                  key={cIdx} 
                  className={`aspect-square w-full rounded border flex items-center justify-center font-mono text-[7px] ${
                    isScanning ? 'bg-cyan-500/40 text-white border-cyan-400 cell-scan-active' : getHeatmapColor(cell)
                  }`}
                >
                  {cell}
                </div>
              );
            })}
          </div>
        </div>

        {/* LSTM Cell state bars */}
        <div className="flex flex-col gap-2.5">
          <span className="text-[10px] font-mono text-slate-500 uppercase">Temporal Memory Cells</span>
          <div className="flex flex-col gap-1.5 text-[10px] font-mono">
            <div className="flex justify-between text-slate-400">
              <span>Forget Gate:</span>
              <span className="text-cyan-400">0.82</span>
            </div>
            <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-cyan-400" style={{ width: '82%' }} />
            </div>
            
            <div className="flex justify-between text-slate-400">
              <span>Input Gate:</span>
              <span className="text-violet-400">0.68</span>
            </div>
            <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-violet-400" style={{ width: '68%' }} />
            </div>

            <div className="flex justify-between text-slate-400">
              <span>Cell State:</span>
              <span className="text-pink-400">0.74</span>
            </div>
            <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-pink-400" style={{ width: '74%' }} />
            </div>
          </div>
        </div>

        {/* Explain text */}
        <div className="flex flex-col gap-1.5 text-xs text-slate-400 leading-relaxed">
          <div className="flex items-center gap-1.5 font-bold text-white">
            <Layers className="w-4 h-4 text-cyan-400" />
            <span>Spatiotemporal Advection</span>
          </div>
          <p className="text-[11px]">
            Air pollution does not just teleport—it diffuses physically across spaces. The 2D convolutional filter inside the ConvLSTM gates tracks spatial advection patterns over time.
          </p>
        </div>

      </div>

    </div>
  );
}
