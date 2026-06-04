'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Wind, MapPin, Radio, ShieldAlert } from 'lucide-react';

interface Props {
  processedData?: any;
  height?: number;
}

// Default simulated nodes/edges centered in Delhi NCR (used as fallback when offline or no data)
const FALLBACK_NODES = [
  { id: 'Punjab Fires', name: 'Punjab Fires', x: 80, y: 50, type: 'fire', val: 320, lat: 30.9010, lon: 75.8573 },
  { id: 'Haryana Fires', name: 'Haryana Fires', x: 120, y: 150, type: 'fire', val: 180, lat: 29.0588, lon: 76.0856 },
  { id: 'Delhi', name: 'Delhi', x: 260, y: 220, type: 'city', val: 268, lat: 28.6139, lon: 77.2090 },
  { id: 'Noida', name: 'Noida', x: 380, y: 240, type: 'city', val: 194, lat: 28.5700, lon: 77.3200 },
  { id: 'Gurugram', name: 'Gurugram', x: 200, y: 280, type: 'city', val: 210, lat: 28.4595, lon: 77.0266 },
  { id: 'Faridabad', name: 'Faridabad', x: 310, y: 310, type: 'city', val: 185, lat: 28.4089, lon: 77.3178 },
  { id: 'Ghaziabad', name: 'Ghaziabad', x: 390, y: 180, type: 'city', val: 225, lat: 28.6692, lon: 77.4538 }
];

const FALLBACK_EDGES = [
  { source: 'Punjab Fires', target: 'Delhi', weight: 0.88, wind: 0.76, x1: 80, y1: 50, x2: 260, y2: 220, dist: 280 },
  { source: 'Punjab Fires', target: 'Haryana Fires', weight: 0.72, wind: 0.61, x1: 80, y1: 50, x2: 120, y2: 150, dist: 130 },
  { source: 'Haryana Fires', target: 'Delhi', weight: 0.81, wind: 0.69, x1: 120, y1: 150, x2: 260, y2: 220, dist: 110 },
  { source: 'Delhi', target: 'Noida', weight: 0.72, wind: 0.44, x1: 260, y1: 220, x2: 380, y2: 240, dist: 25 },
  { source: 'Delhi', target: 'Gurugram', weight: 0.48, wind: 0.31, x1: 260, y1: 220, x2: 200, y2: 280, dist: 30 },
  { source: 'Delhi', target: 'Faridabad', weight: 0.55, wind: 0.38, x1: 260, y1: 220, x2: 310, y2: 310, dist: 28 },
  { source: 'Delhi', target: 'Ghaziabad', weight: 0.61, wind: 0.48, x1: 260, y1: 220, x2: 390, y2: 180, dist: 22 }
];

export default function AdaptiveGraph({ processedData, height = 350 }: Props) {
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(true);

  // Retrieve nodes and edges from backend data or fall back to simulated edges
  const graphData = useMemo(() => {
    if (processedData?.ncr_graph?.nodes && processedData?.ncr_graph?.edges) {
      const backendNodes = processedData.ncr_graph.nodes;
      
      // Find min/max bounds for lat/lon to normalize
      const lats = backendNodes.map((n: any) => n.lat);
      const lons = backendNodes.map((n: any) => n.lon);
      
      const minLat = Math.min(...lats);
      const maxLat = Math.max(...lats);
      const minLon = Math.min(...lons);
      const maxLon = Math.max(...lons);
      
      const latRange = maxLat - minLat || 1;
      const lonRange = maxLon - minLon || 1;
      
      // Map nodes to SVG x, y coordinates
      const nodes = backendNodes.map((n: any) => {
        // Normalize coordinates to fit container bounds: x: 50-400, y: 50-300
        const x = 50 + ((n.lon - minLon) / lonRange) * 350;
        const y = 300 - ((n.lat - minLat) / latRange) * 230; // Invert Y since SVG Y grows downwards
        
        return {
          id: n.id,
          name: n.label || n.id,
          x: Math.round(x),
          y: Math.round(y),
          type: n.is_fire_source ? 'fire' : 'city',
          val: n.val || 185, // Default pollutant value placeholder if missing
          lat: parseFloat(n.lat.toFixed(4)),
          lon: parseFloat(n.lon.toFixed(4))
        };
      });
      
      const nodesMap = new Map<string, any>(nodes.map((n: any) => [n.id, n]));
      
      const edges = processedData.ncr_graph.edges.map((e: any) => {
        const sourceNode = nodesMap.get(e.source);
        const targetNode = nodesMap.get(e.target);
        return {
          ...e,
          x1: sourceNode?.x || 200,
          y1: sourceNode?.y || 200,
          x2: targetNode?.x || 200,
          y2: targetNode?.y || 200
        };
      });

      
      return { nodes, edges };
    }

    return { nodes: FALLBACK_NODES, edges: FALLBACK_EDGES };
  }, [processedData]);

  // Set default selected node once graphData is loaded
  useEffect(() => {
    if (graphData.nodes.length > 0 && !selectedNode) {
      const hasDelhi = graphData.nodes.some((n: any) => n.id === 'Delhi');
      setSelectedNode(hasDelhi ? 'Delhi' : graphData.nodes[0].id);
    }
  }, [graphData.nodes, selectedNode]);


  const activeNodeInfo = useMemo(() => {
    return graphData.nodes.find((n: any) => n.id === selectedNode) || graphData.nodes[0] || { id: 'N/A', name: 'N/A', type: 'city', val: 0, lat: 0, lon: 0 };
  }, [selectedNode, graphData]);


  // Calculate dynamic wind heading details
  const windDir = processedData?.ncr_graph?.wind_dir_deg ?? 315;
  const windSpeed = processedData?.ncr_graph?.wind_speed ?? 12.0;

  const windLabel = useMemo(() => {
    const deg = windDir % 360;
    if (deg >= 337.5 || deg < 22.5) return 'North Wind';
    if (deg >= 22.5 && deg < 67.5) return 'North-East Wind';
    if (deg >= 67.5 && deg < 112.5) return 'East Wind';
    if (deg >= 112.5 && deg < 157.5) return 'South-East Wind';
    if (deg >= 157.5 && deg < 202.5) return 'South Wind';
    if (deg >= 202.5 && deg < 247.5) return 'South-West Wind';
    if (deg >= 247.5 && deg < 292.5) return 'West Wind';
    return 'North-West Wind';
  }, [windDir]);

  // Influence breakdown computed dynamically based on incoming edges
  const influenceData = useMemo(() => {
    if (!selectedNode) return [];
    
    // Find all edges targeting the selected node
    const incoming = graphData.edges
      .filter((e: any) => e.target === selectedNode)
      .sort((a: any, b: any) => b.weight - a.weight)
      .slice(0, 4);
      
    return incoming.map((e: any) => {
      const pct = Math.round(e.weight * 100);
      let color = 'from-blue-500 to-indigo-500';
      if (pct > 75) {
        color = 'from-pink-500 to-red-500';
      } else if (pct > 50) {
        color = 'from-orange-500 to-red-500';
      } else if (pct > 30) {
        color = 'from-cyan-500 to-blue-500';
      }
      
      return {
        source: e.source,
        impact: `${pct}%`,
        val: pct > 75 ? 'Severe impact' : pct > 50 ? 'Moderate impact' : 'Low impact',
        color
      };
    });
  }, [selectedNode, graphData]);

  return (
    <div className="w-full flex flex-col md:flex-row gap-6 p-4 bg-slate-950/40 rounded-xl border border-white/5" style={{ minHeight: height }}>
      
      {/* SVG Canvas map */}
      <div className="flex-grow relative border border-white/5 bg-[#04060f] rounded-lg overflow-hidden h-[330px] flex items-center justify-center">
        <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-900 border border-white/5 text-[10px] font-mono text-slate-400">
          <Wind className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
          <span>{windLabel} Active ({windDir}°, {windSpeed} km/h)</span>
        </div>

        <svg width="100%" height="100%" viewBox="0 0 450 350" className="w-full h-full">
          {/* Grid lines background */}
          <defs>
            <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.02)" strokeWidth="1"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />

          {/* Draw Connection Edges */}
          {graphData.edges.map((edge: any, idx: number) => {
            const isTargeted = edge.target === selectedNode || edge.source === selectedNode;
            return (
              <g key={idx}>
                {/* Base Edge Line */}
                <line
                  x1={edge.x1}
                  y1={edge.y1}
                  x2={edge.x2}
                  y2={edge.y2}
                  stroke={isTargeted ? '#3b82f6' : '#1e293b'}
                  strokeWidth={edge.weight * 3.5}
                  strokeOpacity={isTargeted ? 0.75 : 0.3}
                />
                {/* Moving Atmospheric Particle Flow Overlay */}
                <line
                  x1={edge.x1}
                  y1={edge.y1}
                  x2={edge.x2}
                  y2={edge.y2}
                  stroke={edge.source.toLowerCase().includes('fires') || edge.source.toLowerCase().includes('source') ? '#f43f5e' : '#06b6d4'}
                  strokeWidth={1.5}
                  className="animated-flow-line"
                  strokeOpacity={edge.weight}
                />
              </g>
            );
          })}

          {/* Draw Station Nodes */}
          {graphData.nodes.map((node: any) => {
            const isSelected = node.id === selectedNode;
            const isFire = node.type === 'fire';
            
            return (
              <g 
                key={node.id}
                onClick={() => {
                  if (selectedNode === node.id) {
                    setIsExpanded(prev => !prev);
                  } else {
                    setSelectedNode(node.id);
                    setIsExpanded(true);
                  }
                }}
                className="cursor-pointer select-none"
              >
                {/* Node outer glow */}
                {isSelected && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={isFire ? 14 : 11}
                    fill={isFire ? 'rgba(239, 68, 68, 0.2)' : 'rgba(59, 130, 246, 0.25)'}
                    className="animate-ping"
                  />
                )}
                {/* Core Circle */}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isFire ? 8 : 6}
                  fill={isFire ? '#ef4444' : isSelected ? '#3b82f6' : '#f59e0b'}
                  stroke="#050816"
                  strokeWidth={2}
                />
                {/* Label text */}
                <text
                  x={node.x}
                  y={node.y - 12}
                  textAnchor="middle"
                  fill={isSelected ? '#ffffff' : '#94a3b8'}
                  fontSize={isSelected ? 10 : 8}
                  fontWeight={isSelected ? 'bold' : 'normal'}
                  className="font-sans"
                >
                  {node.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Detail Panel */}
      <div className="w-full md:w-[260px] flex flex-col gap-4">
        <div className="p-4 bg-slate-900/60 rounded-lg border border-white/5">
          <div className="flex items-center gap-2 mb-3">
            {activeNodeInfo.type === 'fire' ? (
              <ShieldAlert className="w-4 h-4 text-red-500 animate-pulse" />
            ) : (
              <MapPin className="w-4 h-4 text-blue-400" />
            )}
            <span className="font-bold text-sm text-white">{activeNodeInfo.name}</span>
          </div>

          <div className="flex flex-col gap-2 text-xs font-mono text-slate-400 mb-4 border-b border-white/5 pb-3">
            <div className="flex justify-between">
              <span>PM2.5 Index:</span>
              <span className={activeNodeInfo.val > 200 ? 'text-red-400 font-bold' : 'text-yellow-400 font-bold'}>
                {Math.round(activeNodeInfo.val)} µg/m³
              </span>
            </div>
            <div className="flex justify-between">
              <span>Node Type:</span>
              <span className="text-white capitalize">{activeNodeInfo.type} Sensor</span>
            </div>
            <div className="flex justify-between">
              <span>Geo Location:</span>
              <span className="text-slate-500">{activeNodeInfo.lat}, {activeNodeInfo.lon}</span>
            </div>
          </div>

          {activeNodeInfo.type === 'city' && influenceData.length > 0 && isExpanded && (
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Spatial Influence Breakdown</span>
              <div className="flex flex-col gap-2 mt-1">
                {influenceData.map((inf: any, i: number) => (
                  <div key={i} className="flex flex-col gap-1">
                    <div className="flex justify-between text-[10px] font-mono">
                      <span className="text-slate-400 truncate max-w-[140px]">{inf.source}</span>
                      <span className="text-white font-bold">{inf.impact}</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div className={`h-full bg-gradient-to-r ${inf.color}`} style={{ width: inf.impact }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
