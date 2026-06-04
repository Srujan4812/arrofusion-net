'use client';

import React, { useState, useCallback, useEffect } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  MarkerType,
  Node,
  Edge
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Play, Cpu, Server, Network, Activity, HelpCircle, Layers, CheckCircle } from 'lucide-react';
import WaveletVisualizer from './WaveletVisualizer';
import AdaptiveGraph from './AdaptiveGraph';
import ConvLSTMVisualizer from './ConvLSTMVisualizer';
import AttentionMap from './AttentionMap';
import CausalAttribution from './CausalAttribution';

// Define layout nodes reflecting the exact HLD Architecture
const initialNodes: Node[] = [
  {
    id: '1',
    type: 'default',
    data: { label: '1. Data Sources Layer\n(CPCB, Weather, NASA Fire)' },
    position: { x: 50, y: 150 },
    style: { background: '#0f172a', color: '#60a5fa', border: '1px solid #2563eb', borderRadius: '8px', padding: '10px', width: 200, fontSize: '12px', fontWeight: 'bold', textAlign: 'center' }
  },
  {
    id: '2',
    type: 'default',
    data: { label: '2. Data Ingestion Layer\n(API, Database, CSV Import)' },
    position: { x: 300, y: 150 },
    style: { background: '#0f172a', color: '#38bdf8', border: '1px solid #0284c7', borderRadius: '8px', padding: '10px', width: 200, fontSize: '12px', fontWeight: 'bold', textAlign: 'center' }
  },
  {
    id: '3',
    type: 'default',
    data: { label: '3. Preprocessing Layer\n(Imputation, Scaling, Outliers)' },
    position: { x: 550, y: 150 },
    style: { background: '#0f172a', color: '#2dd4bf', border: '1px solid #0d9488', borderRadius: '8px', padding: '10px', width: 200, fontSize: '12px', fontWeight: 'bold', textAlign: 'center' }
  },
  {
    id: '4',
    type: 'default',
    data: { label: '4. Feature Engineering Layer\n(Grids, GCN Graphs, Calendar Events)' },
    position: { x: 800, y: 150 },
    style: { background: '#0f172a', color: '#a78bfa', border: '1px solid #7c3aed', borderRadius: '8px', padding: '10px', width: 200, fontSize: '12px', fontWeight: 'bold', textAlign: 'center' }
  },
  
  // 5. Core Model Group
  {
    id: '5',
    type: 'group',
    data: { label: '5. MW-AeroFusion-Net Core spatiotemporal Network' },
    position: { x: 50, y: 280 },
    style: { width: 950, height: 260, border: '2px dashed #8b5cf6', borderRadius: '12px', background: 'rgba(15, 23, 42, 0.35)', color: '#c084fc', padding: '10px', fontWeight: 'bold' }
  },
  {
    id: '5_1',
    type: 'default',
    data: { label: '5.1 Wavelet Intelligence\n(Multi-resolution db4 DWT)' },
    position: { x: 30, y: 80 },
    parentId: '5',
    style: { background: '#050816', color: '#60a5fa', border: '1px solid #3b82f6', borderRadius: '8px', padding: '12px', width: 160, fontSize: '11px', textAlign: 'center' },
    extent: 'parent'
  },
  {
    id: '5_2',
    type: 'default',
    data: { label: '5.2 Adaptive Diffusion Graph\n(Wind & Distance GCN)' },
    position: { x: 220, y: 80 },
    parentId: '5',
    style: { background: '#050816', color: '#06b6d4', border: '1px solid #0891b2', borderRadius: '8px', padding: '12px', width: 160, fontSize: '11px', textAlign: 'center' },
    extent: 'parent'
  },
  {
    id: '5_3',
    type: 'default',
    data: { label: '5.3 ConvLSTM Spatiotemporal\n(Grid Motion Tracker)' },
    position: { x: 410, y: 80 },
    parentId: '5',
    style: { background: '#050816', color: '#2dd4bf', border: '1px solid #0f766e', borderRadius: '8px', padding: '12px', width: 160, fontSize: '11px', textAlign: 'center' },
    extent: 'parent'
  },
  {
    id: '5_4',
    type: 'default',
    data: { label: '5.4 Transformer Encoder\n(Temporal attention)' },
    position: { x: 600, y: 80 },
    parentId: '5',
    style: { background: '#050816', color: '#f59e0b', border: '1px solid #d97706', borderRadius: '8px', padding: '12px', width: 160, fontSize: '11px', textAlign: 'center' },
    extent: 'parent'
  },
  {
    id: '5_5',
    type: 'default',
    data: { label: '5.5 Causal Attention Explanation\n(Attribution Weighting)' },
    position: { x: 780, y: 80 },
    parentId: '5',
    style: { background: '#050816', color: '#ec4899', border: '1px solid #db2777', borderRadius: '8px', padding: '12px', width: 150, fontSize: '11px', textAlign: 'center' },
    extent: 'parent'
  },

  // 6. Prediction Engine
  {
    id: '6',
    type: 'default',
    data: { label: '6. Prediction Engine\n(PM2.5, AQI, Hotspots 1h-7d)' },
    position: { x: 170, y: 590 },
    style: { background: '#0f172a', color: '#fbbf24', border: '1px solid #d97706', borderRadius: '8px', padding: '12px', width: 300, fontSize: '12px', fontWeight: 'bold', textAlign: 'center' }
  },

  // 7. Decision Support
  {
    id: '7',
    type: 'default',
    data: { label: '7. Visualization & Decision Support\n(AQI Cards, Trend Charts, Export)' },
    position: { x: 580, y: 590 },
    style: { background: '#0f172a', color: '#10b981', border: '1px solid #059669', borderRadius: '8px', padding: '12px', width: 300, fontSize: '12px', fontWeight: 'bold', textAlign: 'center' }
  }
];

const initialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', markerEnd: { type: MarkerType.ArrowClosed, color: '#3b82f6' }, style: { stroke: '#3b82f6' } },
  { id: 'e2-3', source: '2', target: '3', markerEnd: { type: MarkerType.ArrowClosed, color: '#38bdf8' }, style: { stroke: '#38bdf8' } },
  { id: 'e3-4', source: '3', target: '4', markerEnd: { type: MarkerType.ArrowClosed, color: '#2dd4bf' }, style: { stroke: '#2dd4bf' } },
  { id: 'e4-5', source: '4', target: '5_1', markerEnd: { type: MarkerType.ArrowClosed, color: '#a78bfa' }, style: { stroke: '#a78bfa' } },
  
  // Model inner sequence
  { id: 'e5_1-2', source: '5_1', target: '5_2', markerEnd: { type: MarkerType.ArrowClosed, color: '#8b5cf6' }, style: { stroke: '#8b5cf6' } },
  { id: 'e5_2-3', source: '5_2', target: '5_3', markerEnd: { type: MarkerType.ArrowClosed, color: '#8b5cf6' }, style: { stroke: '#8b5cf6' } },
  { id: 'e5_3-4', source: '5_3', target: '5_4', markerEnd: { type: MarkerType.ArrowClosed, color: '#8b5cf6' }, style: { stroke: '#8b5cf6' } },
  { id: 'e5_4-5', source: '5_4', target: '5_5', markerEnd: { type: MarkerType.ArrowClosed, color: '#8b5cf6' }, style: { stroke: '#8b5cf6' } },
  
  // Merge to prediction and decision layers
  { id: 'e5_5-6', source: '5_5', target: '6', markerEnd: { type: MarkerType.ArrowClosed, color: '#ec4899' }, style: { stroke: '#ec4899' } },
  { id: 'e6-7', source: '6', target: '7', markerEnd: { type: MarkerType.ArrowClosed, color: '#10b981' }, style: { stroke: '#10b981' } }
];

interface Props {
  processedData: any;
  onGuidedWalkthroughComplete?: () => void;
}

export default function ArchitectureExplorer({ processedData, onGuidedWalkthroughComplete }: Props) {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [selectedBlock, setSelectedBlock] = useState<string | null>(null);
  
  // Guided Walkthrough State
  const [isGuidedMode, setIsGuidedMode] = useState(false);
  const [guidedStep, setGuidedStep] = useState(0);
  
  const blocksOrder = ['1', '2', '3', '4', '5_1', '5_2', '5_3', '5_4', '5_5', '6', '7'];

  // Handle guided walk forward
  const advanceGuidedStep = useCallback(() => {
    if (guidedStep < blocksOrder.length) {
      const nextBlock = blocksOrder[guidedStep];
      setSelectedBlock(nextBlock);
      
      // Update nodes list to highlight current guided node
      setNodes((nds) =>
        nds.map((node) => {
          const isCurrent = node.id === nextBlock;
          return {
            ...node,
            style: {
              ...node.style,
              boxShadow: isCurrent ? '0 0 25px rgba(59, 130, 246, 0.8)' : 'none',
              transform: isCurrent ? 'scale(1.06)' : 'none',
              transition: 'all 0.5s ease'
            }
          };
        })
      );
      
      setGuidedStep((prev) => prev + 1);
    } else {
      // Completed walkthrough
      setIsGuidedMode(false);
      setGuidedStep(0);
      setSelectedBlock(null);
      
      // Reset node styles
      setNodes(initialNodes);
      
      if (onGuidedWalkthroughComplete) {
        onGuidedWalkthroughComplete();
      }
    }
  }, [guidedStep, setNodes, onGuidedWalkthroughComplete]);

  // Click handler on React Flow nodes
  const onNodeClick = (_: any, node: Node) => {
    if (node.type !== 'group') {
      setSelectedBlock(node.id);
    }
  };

  const getBlockDetails = (id: string) => {
    switch (id) {
      case '1':
        return {
          title: 'Data Sources Layer',
          purpose: 'Unified aggregation of heterogeneous spatiotemporal climate feeds.',
          inputs: 'Real-time sensors, telemetry coordinates.',
          outputs: 'Asynchronous streaming buffers.',
          math: 'S_total = { F_cpcb(t), F_imd(t), F_nasa(t), F_traffic(t) }',
          description: 'Pollution levels are governed by a complex mesh of meteorological, urban traffic, and agricultural fire factors. This layer pools live sensor nodes into a synchronized multivariate time series.',
          component: <div className="p-4 border border-white/5 rounded-lg bg-slate-900/50 text-xs font-mono text-cyan-400">
            [Stream Ingest] Delhi: 246.5 µg/m³ | Stubble Fire Active: 312 counts | Wind Dir: 315° | Temp: 22°C
          </div>
        };
      case '2':
        return {
          title: 'Data Ingestion Layer',
          purpose: 'Validates structure and registers dataset transactions.',
          inputs: 'Raw CSV, Excel, Parquet file uploads.',
          outputs: 'Structured pandas databases, database records.',
          math: 'Q = 100 - f(Missing) - f(Duplicates) - f(Outliers)',
          description: 'Analyzes files for schema conformance, detects key headers (pm25, temperature, wind, fire counts), measures missing value ratios, and computes a data quality index before allowing writes.',
          component: <div className="p-4 bg-slate-900/40 rounded-lg text-xs flex flex-col gap-2">
            <div className="flex justify-between font-mono text-slate-400 border-b border-white/5 pb-1">
              <span>Ingested File:</span>
              <span className="text-cyan-400">{processedData?.filename || 'sample_ncr_pm25.csv'}</span>
            </div>
            <div className="flex justify-between font-mono text-slate-400">
              <span>Row Count:</span>
              <span className="text-white">{processedData?.row_count || '720'}</span>
            </div>
            <div className="flex justify-between font-mono text-slate-400">
              <span>Quality Score:</span>
              <span className="text-emerald-400">{processedData?.quality_score || '99.18'}%</span>
            </div>
          </div>
        };
      case '3':
        return {
          title: 'Preprocessing Layer',
          purpose: 'Linear repair, imputation, and outlier winsorization.',
          inputs: 'Noisy data DataFrame.',
          outputs: 'Interpolated, capped, and MinMax normalized arrays.',
          math: 'X_imputed = interpolate_linear(X_missing) \\\\ X_scaled = (X - X_min) / (X_max - X_min)',
          description: 'Applies continuous linear interpolation to temporal gaps, clips faulty spikes using IQR (Interquartile Range) bounds, and scales inputs between [0, 1] to prevent model gradient explosion.',
          component: <div className="p-4 bg-slate-900/40 rounded-lg text-xs font-mono text-slate-400 flex flex-col gap-1">
            <span className="text-emerald-400">✓ Linear Interpolation: 100% Resolved</span>
            <span className="text-cyan-400">✓ IQR Outlier Clamping: Active</span>
            <span className="text-violet-400">✓ MinMaxScaler: Fitted and Cached</span>
          </div>
        };
      case '4':
        return {
          title: 'Feature Engineering Layer',
          purpose: 'Spatiotemporal grid mapping, calendar event encoding.',
          inputs: 'Cleaned DataFrame, wind speed, wind direction.',
          outputs: 'Spatiotemporal sequences X_temp, X_spat, NCR Adjacency matrix A.',
          math: 'w_{ij} = e^{-d_{ij}^2 / \\sigma^2} + \\alpha \\cdot \\cos(\\theta_{wind} - \\phi_{ij})',
          description: 'Injects event flags (Diwali peaks, rush hours). Maps coordinates to 5x5 grids for ConvLSTM and generates spatial adjacency edge weights influenced by wind direction and distance.',
          component: <div className="p-2 border border-white/5 rounded bg-slate-900/50">
            <AdaptiveGraph processedData={processedData} height={200} />
          </div>
        };
      case '5_1':
        return {
          title: 'Wavelet Intelligence Layer',
          purpose: 'Decomposes complex signals into separate frequency bands.',
          inputs: 'Unified PM2.5 temporal sequences [B, T, C].',
          outputs: 'Low-frequency LF, Mid-frequency MF, and High-frequency HF bands.',
          math: 'cA, cD_3, cD_2, cD_1 = DWT(X_{pm25})',
          description: 'Applies Discrete Wavelet Transform (DWT) using Daubechies-4 filter. Separates seasonal trends (Low Freq), diurnal commuting cycles (Mid Freq), and sudden smoke spikes (High Freq) for targeted neural learning.',
          component: <div className="p-2 bg-[#04060f] rounded-lg">
            <WaveletVisualizer processedData={processedData} height={180} />
          </div>
        };
      case '5_2':
        return {
          title: 'Adaptive Diffusion Graph Network',
          purpose: 'Message passing across spatiotemporal nodes.',
          inputs: 'Node feature snapshots [B, N, F], wind vectors.',
          outputs: 'Spatially propagated node embeddings.',
          math: 'H^{(l+1)} = \\sum_{k=0}^{K} \\theta_k (D^{-1}A)^k H^{(l)} + Softmax(E E^T) H^{(l)}',
          description: 'Executes Multi-step diffusion convolution. Propagates air pollution embeddings from Punjab crop burning hotspots down to Delhi NCR nodes based on distance and dynamic wind vectors.',
          component: <div className="p-2 bg-[#04060f] rounded-lg">
            <AdaptiveGraph processedData={processedData} height={180} />
          </div>
        };
      case '5_3':
        return {
          title: 'ConvLSTM Spatiotemporal Engine',
          purpose: 'Learns spatial flow and advection patterns over grid arrays.',
          inputs: '2D grid sequences [B, T, C, H, W] representing pollution heatmaps.',
          outputs: 'Final spatiotemporal representation vector.',
          math: 'i_t = \\sigma(W_{xi} * X_t + W_{hi} * H_{t-1} + b_i)',
          description: 'Replaces dense matrix multiplication inside the LSTM gates with 2D spatial convolution scanning. Models physical atmospheric advection (smoke drift) over the NCR 2D grid.',
          component: <div className="p-2 bg-[#04060f] rounded-lg">
            <ConvLSTMVisualizer height={180} />
          </div>
        };
      case '5_4':
        return {
          title: 'Transformer Encoder',
          purpose: 'Models long-range temporal dependencies and delay patterns.',
          inputs: 'Fused clean temporal features [B, T, F].',
          outputs: 'Self-attended temporal representations.',
          math: 'Attention(Q, K, V) = Softmax( Q K^T / \\sqrt{d_k} ) V',
          description: 'Passes sequences through multi-head self-attention. Captures recurring weekly cycles, delayed meteorological factors, and long-term trends across time horizons.',
          component: <div className="p-2 bg-[#04060f] rounded-lg">
            <AttentionMap height={180} />
          </div>
        };
      case '5_5':
        return {
          title: 'Causal Attention Explanation Layer',
          purpose: 'Assigns explainability weights to external inputs.',
          inputs: 'Fused neural features, factor embeddings.',
          outputs: 'Explanation weights, causality scores.',
          math: 'Attn_{weights} = Softmax( Q(Features) \\cdot K(Factors)^T / \\sqrt{d} )',
          description: 'Learns queries against target factor embeddings (traffic, weather, fires, festivals, wind), outputting dynamic causal attention scores representing real-time pollution catalysts.',
          component: <div className="p-2 bg-[#04060f] rounded-lg">
            <CausalAttribution processedData={processedData} height={180} />
          </div>
        };
      case '6':
        return {
          title: 'Prediction Engine',
          purpose: 'Outputs actionable multi-horizon forecasts.',
          inputs: 'Causal representation vector [B, 128].',
          outputs: 'Forecast PM2.5, AQI classification, Hotspot indicators.',
          math: 'Y_{forecast} = nn.Linear(Features)',
          description: 'Flashes predictions for the next hour, 6 hours, 24 hours, and 7 days. Classifies AQI severity classes (Good, Moderate, Poor, Severe) and triggers warnings for regional hotspots.',
          component: <div className="p-4 bg-slate-900/40 rounded-lg text-xs font-mono text-slate-400 flex flex-col gap-2">
            <div className="flex justify-between border-b border-white/5 pb-1">
              <span>Next Hour Forecast:</span>
              <span className="text-cyan-400 font-bold">142 µg/m³</span>
            </div>
            <div className="flex justify-between border-b border-white/5 pb-1">
              <span>24 Hour Forecast:</span>
              <span className="text-yellow-400 font-bold">186 µg/m³</span>
            </div>
            <div className="flex justify-between">
              <span>AQI Severity:</span>
              <span className="text-red-400 font-bold">Severe Classification</span>
            </div>
          </div>
        };
      case '7':
        return {
          title: 'Visualization & Decision Support',
          purpose: 'SaaS monitoring charts, diagnostic alerts, export tools.',
          inputs: 'Prediction logs, SHAP values, attention scores.',
          outputs: 'Decision dashboards, alerts, explainability reports.',
          math: 'AQI \\in [Good, Moderate, Poor, Severe]',
          description: 'Translates high-dimensional model forecasts into intuitive widgets, showing regional pollution spread heatmaps, fire-influence correlation coefficients, and PDF executive summaries.',
          component: <div className="p-4 border border-emerald-500/20 bg-emerald-950/10 rounded-lg text-xs text-emerald-400 flex flex-col gap-1">
            <span>✓ Alerts Engine: Operational</span>
            <span>✓ PDF Reporting Service: Compiled</span>
            <span>✓ Live Integrations API: Listening</span>
          </div>
        };
      default:
        return null;
    }
  };

  const details = selectedBlock ? getBlockDetails(selectedBlock) : null;

  return (
    <div className="w-full h-full relative flex flex-col">
      
      {/* Explorer Controls Bar */}
      <div className="absolute top-4 left-4 z-10 flex gap-3">
        <button
          onClick={() => {
            setIsGuidedMode(true);
            setGuidedStep(0);
            advanceGuidedStep();
          }}
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg text-xs font-semibold shadow-lg shadow-blue-500/20 transition-all"
        >
          <Play className="w-3.5 h-3.5 fill-white" />
          Guided Review Mode
        </button>
        {isGuidedMode && (
          <button
            onClick={advanceGuidedStep}
            className="flex items-center gap-1.5 px-3 py-2 border border-white/10 bg-slate-900/80 text-white rounded-lg text-xs font-medium hover:bg-slate-800 transition-all"
          >
            Next Layer ({guidedStep}/{blocksOrder.length})
          </button>
        )}
      </div>

      {/* React Flow Workspace */}
      <div className="flex-grow w-full h-[650px] bg-[#04060f] border border-white/5 rounded-xl overflow-hidden relative">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={onNodeClick}
          fitView
          fitViewOptions={{ padding: 0.25 }}
        >
          <Background color="#1e293b" gap={24} size={1} />
          <Controls className="bg-slate-900 border border-white/5 text-white" />
          <MiniMap 
            nodeColor={() => '#0f172a'}
            maskColor="rgba(5, 8, 22, 0.7)"
            className="bg-slate-950 border border-white/5"
          />
        </ReactFlow>
      </div>

      {/* Premium Detail Modal Overlay */}
      <AnimatePresence>
        {selectedBlock && details && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="glass-panel w-full max-w-3xl rounded-xl border border-white/10 p-6 flex flex-col gap-6 relative shadow-2xl shadow-blue-900/10 overflow-y-auto max-h-[90vh]"
            >
              {/* Close Button */}
              <button 
                onClick={() => {
                  setSelectedBlock(null);
                  setIsGuidedMode(false);
                }}
                className="absolute top-4 right-4 p-1.5 rounded-lg border border-white/5 bg-slate-900/50 hover:bg-slate-800 text-slate-400 hover:text-white transition-all"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Title Header */}
              <div className="flex items-center gap-3 pb-4 border-b border-white/5">
                <div className="w-10 h-10 rounded-lg bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white tracking-wide">{details.title}</h3>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">{details.purpose}</p>
                </div>
              </div>

              {/* Grid content */}
              <div className="grid md:grid-cols-2 gap-6 items-start">
                {/* Text Specifications */}
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1 bg-slate-900/40 p-3 rounded-lg border border-white/5">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Inputs & Tensors</span>
                    <span className="text-xs font-mono text-cyan-400">{details.inputs}</span>
                  </div>
                  <div className="flex flex-col gap-1 bg-slate-900/40 p-3 rounded-lg border border-white/5">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Outputs & Projections</span>
                    <span className="text-xs font-mono text-violet-400">{details.outputs}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Equation</span>
                    <div className="p-3 bg-[#04060f] rounded-lg border border-white/5 font-mono text-xs text-amber-400 overflow-x-auto whitespace-pre-wrap">
                      {details.math}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5 text-xs text-slate-300 leading-relaxed">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Functional Description</span>
                    <p>{details.description}</p>
                  </div>
                </div>

                {/* Live Visualization Embed */}
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500 mb-1">Live Pipeline Visualization</span>
                  <div className="border border-white/5 rounded-xl bg-[#04060f] overflow-hidden">
                    {details.component}
                  </div>
                </div>
              </div>

              {/* Footer navigation */}
              <div className="flex justify-between items-center pt-4 border-t border-white/5 text-xs">
                <span className="text-slate-500 font-mono">MW-AeroFusion-Net Core v1.0</span>
                {isGuidedMode ? (
                  <button 
                    onClick={advanceGuidedStep}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded font-medium transition-all"
                  >
                    Next Layer
                  </button>
                ) : (
                  <button 
                    onClick={() => setSelectedBlock(null)}
                    className="px-4 py-2 border border-white/10 hover:bg-white/5 text-white rounded font-medium transition-all"
                  >
                    Close Specifications
                  </button>
                )}
              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
