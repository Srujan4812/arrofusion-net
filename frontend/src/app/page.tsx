'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Activity, ShieldAlert, Cpu, Network, ArrowRight } from 'lucide-react';

export default function LandingPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Neural Network Animated Particles Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      color: string;
    }> = [];

    const numParticles = 85;

    // Create particles
    for (let i = 0; i < numParticles; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        radius: Math.random() * 2 + 1,
        color: i % 3 === 0 ? '#3b82f6' : i % 3 === 1 ? '#06b6d4' : '#8b5cf6', // electric blue, cyan, violet
      });
    }

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      
      // Draw background noise/atmosphere
      ctx.fillStyle = '#050816';
      ctx.fillRect(0, 0, width, height);

      // Draw connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const p1 = particles[i];
          const p2 = particles[j];
          const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);

          if (dist < 130) {
            const alpha = (1 - dist / 130) * 0.16;
            ctx.strokeStyle = `rgba(59, 130, 246, ${alpha})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
        }
      }

      // Draw particles
      particles.forEach((p) => {
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0; // reset

        // Move
        p.x += p.vx;
        p.y += p.vy;

        // Bounce
        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;
      });

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div className="relative min-h-screen flex flex-col justify-between overflow-hidden">
      {/* Neural Background */}
      <canvas ref={canvasRef} className="absolute inset-0 z-0 pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 px-8 py-6 flex justify-between items-center max-w-7xl mx-auto w-full border-b border-white/5 bg-slate-950/20 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-600 via-cyan-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Cpu className="w-5 h-5 text-white" />
          </div>
          <span className="font-semibold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-400 to-indigo-400">
            MW-AeroFusion-Net
          </span>
        </div>
        <nav className="hidden md:flex items-center gap-8 text-sm text-slate-400 font-medium">
          <Link href="#features" className="hover:text-cyan-400 transition-colors">Features</Link>
          <Link href="/workspace?tab=explorer" className="hover:text-blue-400 transition-colors">Architecture</Link>
          <Link href="/workspace?tab=dashboard" className="hover:text-indigo-400 transition-colors">Analytics</Link>
        </nav>
        <Link href="/workspace" className="relative group inline-flex items-center gap-2 px-5 py-2 rounded-full border border-cyan-500/30 bg-cyan-950/20 text-cyan-400 text-xs font-semibold uppercase tracking-wider overflow-hidden hover:bg-cyan-500/10 transition-all duration-300">
          Launch Console
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
        </Link>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 flex-grow flex items-center px-6 max-w-7xl mx-auto w-full py-20">
        <div className="grid md:grid-cols-2 gap-16 items-center">
          
          {/* Typography */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="flex flex-col gap-6"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-blue-500/20 bg-blue-950/30 text-blue-400 text-xs font-medium w-fit">
              <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
              Spatio-Temporal Deep Learning Architecture
            </div>
            
            <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-tight text-white">
              MW-AeroFusion-Net
            </h1>
            
            <h2 className="text-xl md:text-2xl font-medium text-cyan-400 tracking-wide">
              Explainable PM2.5 Forecasting Platform
            </h2>
            
            <p className="text-slate-400 text-base leading-relaxed max-w-xl">
              An enterprise-grade spatiotemporal AI platform. Deconstructs noisy urban environment signals with Multi-Resolution Wavelets and models atmospheric dispersion across India via Adaptive Graph ConvLSTMs.
            </p>
            
            <div className="flex flex-wrap gap-4 mt-4">
              <Link href="/workspace" className="px-8 py-3.5 rounded-lg bg-gradient-to-r from-blue-600 via-cyan-500 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold shadow-lg shadow-cyan-500/15 hover:shadow-cyan-500/25 transition-all text-sm flex items-center gap-2">
                Launch Platform
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/workspace?tab=explorer" className="px-8 py-3.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-white font-semibold transition-all text-sm">
                Explore Architecture
              </Link>
              <Link href="/workspace?tab=dashboard" className="px-8 py-3.5 rounded-lg border border-cyan-500/20 bg-cyan-950/10 text-cyan-400 font-semibold hover:bg-cyan-500/10 transition-all text-sm">
                View Analytics
              </Link>
            </div>
          </motion.div>

          {/* Graphical Blueprint Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.0, delay: 0.2 }}
            className="glass-panel rounded-2xl p-8 border border-white/5 relative overflow-hidden flex flex-col justify-between h-[450px]"
          >
            <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-gradient-to-br from-cyan-500/10 to-indigo-500/5 rounded-full filter blur-3xl pointer-events-none" />
            
            <div>
              <div className="flex justify-between items-center border-b border-white/5 pb-4 mb-6">
                <span className="text-xs font-mono uppercase tracking-widest text-slate-500">Live Architecture Layer</span>
                <span className="text-xs px-2 py-0.5 rounded border border-green-500/30 bg-green-950/20 text-green-400 font-mono">Active</span>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Multivariate Aero-Dispersion</h3>
              <p className="text-xs text-slate-400 leading-relaxed mb-6">
                Fusing CPCB monitoring feeds, MODIS fire hotspots, and IMD meteorology grids into a unified spatial tensor.
              </p>
            </div>

            {/* Neural Map Illustration */}
            <div className="flex-grow flex items-center justify-center relative bg-[#04060f]/60 rounded-lg border border-white/5 p-4 mb-4">
              <div className="grid grid-cols-5 gap-2 w-full text-center text-[10px] font-mono text-slate-500">
                <div className="p-2 border border-dashed border-white/5 rounded flex flex-col gap-1 items-center">
                  <Activity className="w-4 h-4 text-blue-400" />
                  <span>DWT</span>
                </div>
                <div className="p-2 border border-dashed border-white/5 rounded flex flex-col gap-1 items-center">
                  <Network className="w-4 h-4 text-cyan-400" />
                  <span>GCN</span>
                </div>
                <div className="p-2 border border-dashed border-white/5 rounded flex flex-col gap-1 items-center">
                  <Cpu className="w-4 h-4 text-indigo-400" />
                  <span>LSTM</span>
                </div>
                <div className="p-2 border border-dashed border-white/5 rounded flex flex-col gap-1 items-center">
                  <Activity className="w-4 h-4 text-violet-400" />
                  <span>TRANS</span>
                </div>
                <div className="p-2 border border-dashed border-white/5 rounded flex flex-col gap-1 items-center">
                  <ShieldAlert className="w-4 h-4 text-pink-400" />
                  <span>SHAP</span>
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center text-xs text-slate-500 font-mono">
              <span>NCR GRID RES: 2km x 2km</span>
              <span>INFERENCE CADENCE: Hourly</span>
            </div>
          </motion.div>

        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 py-8 bg-slate-950/20 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-slate-500">
          <span>© 2026 MW-AeroFusion-Net AI Platform. Production-grade Spatiotemporal Research.</span>
          <div className="flex gap-6">
            <span className="hover:text-slate-400 transition-colors">Privacy Policy</span>
            <span className="hover:text-slate-400 transition-colors">Terms of Service</span>
            <span className="hover:text-slate-400 transition-colors">API Docs</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
