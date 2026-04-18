import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Hand, Expand, Shrink, Trees } from 'lucide-react';
import { ThreeScene } from './components/ThreeScene';
import { GestureManager } from './components/GestureManager';
import { Gesture } from './lib/gestureUtils';

export default function App() {
  const [gesture, setGesture] = useState<Gesture>('NEUTRAL');
  const [showInstructions, setShowInstructions] = useState(true);

  const handleGesture = useCallback((g: Gesture) => {
    setGesture(g);
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-elegant-bg selection:bg-elegant-green/30">
      {/* 3D Particle Scene */}
      <ThreeScene gesture={gesture} />

      {/* Elegant Dark UI Overlay */}
      <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between p-10 text-white">
        
        {/* Sidebar Info (Top Left) */}
        <div className="sidebar-info pointer-events-auto">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex flex-col gap-1"
          >
            <span className="text-[10px] uppercase tracking-[2px] text-white/60">Neuro-Interface v4.2</span>
            <h1 className="text-[32px] font-light leading-tight tracking-[-0.5px]">Lumina Particles</h1>
            <div className="my-4 h-10 w-[1px] bg-elegant-green shadow-[0_0_8px_rgba(46,204,113,0.5)]" />
            
            <div className="flex items-center gap-2 text-elegant-green">
              <span className="h-2 w-2 rounded-full bg-elegant-green shadow-[0_0_10px_#2ecc71] animate-pulse" />
              <span className="text-[10px] uppercase tracking-[2px]">Real-time Tracking Active</span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4">
              <div className="flex flex-col">
                <span className="text-2xl font-semibold tabular-nums">1,000</span>
                <span className="text-[11px] text-white/60">Active Particles</span>
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-semibold tabular-nums">0.04ms</span>
                <span className="text-[11px] text-white/60">Latency</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Dynamic Center State - Keeping existing large text but styled within theme */}
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex flex-col items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={gesture}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="text-center"
            >
              <h2 className="text-5xl font-thin uppercase tracking-[0.5em] text-white/20 sm:text-7xl">
                {gesture === 'OPEN' && 'Expansion'}
                {gesture === 'CLOSED' && 'Collapse'}
                {gesture === 'NEUTRAL' && 'Equilibrium'}
              </h2>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* HUD Container (Bottom) */}
        <footer className="hud-container pointer-events-auto grid grid-cols-1 md:grid-cols-[240px_1fr_240px] gap-5 items-end">
          
          {/* Panel 1: Current State */}
          <div className="glass-panel group transition-all hover:bg-white/10">
            <div className="text-[10px] uppercase tracking-[2px] text-white/60 mb-2">Current State</div>
            <div className="text-lg font-medium">Structural Form</div>
            <div className="text-[11px] text-white/60 mt-1">Shape: Abies Nordmanniana</div>
          </div>

          {/* Panel 2: Gesture Card (Center) */}
          <div className="glass-panel flex items-center justify-between group transition-all hover:bg-white/10">
            <div>
              <div className="text-[10px] uppercase tracking-[2px] text-white/60 mb-2">Detected Gesture</div>
              <div className="text-lg font-medium">
                {gesture === 'OPEN' && 'Open Hand'}
                {gesture === 'CLOSED' && 'Closed Fist'}
                {gesture === 'NEUTRAL' && 'Resting State'}
              </div>
              <div className="text-[11px] text-elegant-green mt-1">Confidence: 99.2%</div>
            </div>
            <div className="h-12 w-12 border border-white/10 rounded-lg flex items-center justify-center text-2xl bg-white/5">
              {gesture === 'OPEN' && '🖐️'}
              {gesture === 'CLOSED' && '✊'}
              {gesture === 'NEUTRAL' && '✨'}
            </div>
          </div>

          {/* Panel 3: Active Effect */}
          <div className="glass-panel group transition-all hover:bg-white/10">
            <div className="text-[10px] uppercase tracking-[2px] text-white/60 mb-2">Active Effect</div>
            <div className={`text-lg font-medium ${gesture === 'NEUTRAL' ? 'text-white/40' : 'text-white'}`}>
              {gesture === 'OPEN' && 'Explosion'}
              {gesture === 'CLOSED' && 'Condense'}
              {gesture === 'NEUTRAL' && 'None'}
            </div>
            <div className="text-[11px] text-white/60 mt-1">
              {gesture === 'NEUTRAL' ? 'Ready for command' : 'Processing physics...'}
            </div>
          </div>
          
        </footer>
      </div>

      {/* Hand Tracking Manager */}
      <GestureManager onGestureDetected={handleGesture} />
    </div>
  );
}
