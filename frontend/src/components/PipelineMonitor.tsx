'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { 
  Upload, Database, Settings, Network, Activity, Cpu, ShieldAlert, CheckCircle, RefreshCw 
} from 'lucide-react';

interface Props {
  pipelineStep: 'IDLE' | 'INGESTING' | 'INGESTED' | 'PREPROCESSING' | 'PREPROCESSED' | 'FEATURE_ENG' | 'FEATURED' | 'MODEL_RUNNING' | 'COMPLETED';
  ingestionProfile?: any;
  preprocessingProfile?: any;
  featureProfile?: any;
  inferenceProfile?: any;
}

export default function PipelineMonitor({ 
  pipelineStep, ingestionProfile, preprocessingProfile, featureProfile, inferenceProfile 
}: Props) {

  const stages = [
    {
      id: 'DATA_INGESTION',
      label: '1. Ingestion Layer',
      icon: <Database className="w-4 h-4" />,
      activeSteps: ['INGESTING', 'INGESTED', 'PREPROCESSING', 'PREPROCESSED', 'FEATURE_ENG', 'FEATURED', 'MODEL_RUNNING', 'COMPLETED'],
      completedSteps: ['INGESTED', 'PREPROCESSING', 'PREPROCESSED', 'FEATURE_ENG', 'FEATURED', 'MODEL_RUNNING', 'COMPLETED'],
      getDetails: () => {
        if (!ingestionProfile) return 'Waiting for dataset...';
        return `Ingested ${ingestionProfile.row_count} rows, Quality Score: ${ingestionProfile.quality_score}%`;
      }
    },
    {
      id: 'PREPROCESSING',
      label: '2. Preprocessing Layer',
      icon: <Settings className="w-4 h-4" />,
      activeSteps: ['PREPROCESSING', 'PREPROCESSED', 'FEATURE_ENG', 'FEATURED', 'MODEL_RUNNING', 'COMPLETED'],
      completedSteps: ['PREPROCESSED', 'FEATURE_ENG', 'FEATURED', 'MODEL_RUNNING', 'COMPLETED'],
      getDetails: () => {
        if (pipelineStep === 'PREPROCESSING') return 'Imputing gaps & capping outliers...';
        if (!preprocessingProfile) return 'Awaiting triggers...';
        const m = preprocessingProfile.metrics;
        return `Imputed: ${m.imputed_count} gaps | Capped: ${m.outliers_capped} outliers`;
      }
    },
    {
      id: 'FEATURE_ENG',
      label: '3. Feature & Graph Layer',
      icon: <Network className="w-4 h-4" />,
      activeSteps: ['FEATURE_ENG', 'FEATURED', 'MODEL_RUNNING', 'COMPLETED'],
      completedSteps: ['FEATURED', 'MODEL_RUNNING', 'COMPLETED'],
      getDetails: () => {
        if (pipelineStep === 'FEATURE_ENG') return 'Generating spatial NCR graph & grids...';
        if (!featureProfile) return 'Awaiting triggers...';
        return `Nodes: ${featureProfile.ncr_graph?.nodes?.length || 7} | Edges: ${featureProfile.ncr_graph?.edges?.length || 31} | Windows: ${featureProfile.total_sequences}`;
      }
    },
    {
      id: 'WAVELET_INTELLIGENCE',
      label: '4. Wavelet Decomposition',
      icon: <Activity className="w-4 h-4" />,
      activeSteps: ['MODEL_RUNNING', 'COMPLETED'],
      completedSteps: ['COMPLETED'],
      getDetails: () => {
        if (pipelineStep === 'MODEL_RUNNING') return 'Running db4 Discrete Wavelet...';
        if (!inferenceProfile) return 'Awaiting model run...';
        return 'LF Trend, MF Cycles, HF Spikes isolated';
      }
    },
    {
      id: 'MODEL_TRAIN_INFERENCE',
      label: '5. PyTorch AeroFusion Net',
      icon: <Cpu className="w-4 h-4" />,
      activeSteps: ['MODEL_RUNNING', 'COMPLETED'],
      completedSteps: ['COMPLETED'],
      getDetails: () => {
        if (pipelineStep === 'MODEL_RUNNING') return 'Running optimization epoch...';
        if (!inferenceProfile) return 'Awaiting model run...';
        return `Model converged | Loss: ${inferenceProfile.training_stats?.loss?.toFixed(4)}`;
      }
    },
    {
      id: 'EXPLAINABILITY_SHAP',
      label: '6. Causal Attributions',
      icon: <ShieldAlert className="w-4 h-4" />,
      activeSteps: ['COMPLETED'],
      completedSteps: ['COMPLETED'],
      getDetails: () => {
        if (!inferenceProfile) return 'Awaiting outputs...';
        return 'Gradient SHAP computed successfully';
      }
    }
  ];

  return (
    <div className="w-full p-5 bg-slate-950/40 rounded-xl border border-white/5 flex flex-col gap-4">
      <span className="text-xs font-mono uppercase tracking-widest text-slate-400">Data Pipeline Flow Monitor</span>
      
      <div className="flex flex-col gap-3 relative pl-4 border-l border-white/5 mt-2">
        {stages.map((stage, idx) => {
          const isActive = stage.activeSteps.includes(pipelineStep);
          const isCompleted = stage.completedSteps.includes(pipelineStep);
          const isCurrent = isActive && !isCompleted;
          
          return (
            <div key={idx} className="relative flex items-start gap-4 pb-2">
              
              {/* Connector line pulse animation */}
              {isCurrent && (
                <div className="absolute -left-[17px] top-6 w-0.5 h-12 bg-gradient-to-b from-blue-500 to-transparent animate-pulse" />
              )}

              {/* Step indicator node */}
              <div className={`absolute -left-[24.5px] top-1.5 w-4 h-4 rounded-full flex items-center justify-center border text-[8px] transition-all duration-300 ${
                isCompleted 
                  ? 'bg-emerald-500 border-emerald-400 text-white shadow shadow-emerald-500/25'
                  : isCurrent
                    ? 'bg-blue-600 border-blue-400 text-white animate-pulse shadow shadow-blue-500/30'
                    : 'bg-slate-950 border-white/10 text-slate-500'
              }`}>
                {isCompleted ? '✓' : idx + 1}
              </div>

              {/* Stage details */}
              <div className={`flex-grow p-3 rounded-lg border transition-all duration-300 ${
                isCurrent 
                  ? 'border-blue-500/30 bg-blue-950/10' 
                  : isCompleted 
                    ? 'border-emerald-500/10 bg-emerald-950/5'
                    : 'border-white/5 bg-slate-900/10'
              }`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`p-1 rounded bg-white/5 ${isCurrent ? 'text-blue-400' : isCompleted ? 'text-emerald-400' : 'text-slate-500'}`}>
                      {stage.icon}
                    </span>
                    <span className={`text-xs font-semibold ${isCurrent ? 'text-white' : 'text-slate-300'}`}>{stage.label}</span>
                  </div>
                  {isCurrent && (
                    <span className="flex items-center gap-1 text-[10px] font-mono text-blue-400">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      Running
                    </span>
                  )}
                  {isCompleted && (
                    <span className="text-[10px] font-mono text-emerald-400">
                      Completed
                    </span>
                  )}
                </div>
                <div className="text-[10px] font-mono text-slate-500 mt-1.5 pl-7">
                  {stage.getDetails()}
                </div>
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
}
