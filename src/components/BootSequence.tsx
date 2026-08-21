import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Cpu, Database, MapPin, Radio, ShieldCheck, Zap } from 'lucide-react';

interface BootSequenceProps {
  onComplete: () => void;
}

export const BootSequence: React.FC<BootSequenceProps> = ({ onComplete }) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [skipped, setSkipped] = useState(false);

  const steps = [
    { text: 'INITIALIZING CIVICTWIN URBAN CORE...', icon: Cpu, color: 'text-cyan-400' },
    { text: 'CONNECTING IOT SENSOR TELEMETRY MESH (12,842 NODES)...', icon: Radio, color: 'text-blue-400' },
    { text: 'LOADING SPATIAL GIS & DIGITAL TWIN MESH...', icon: MapPin, color: 'text-emerald-400' },
    { text: 'ACTIVATING MULTI-FACTOR AI RISK SCORING ENGINE...', icon: Zap, color: 'text-amber-400' },
    { text: 'CALIBRATING URBAN PREDICTION & WHAT-IF SIMULATOR...', icon: Database, color: 'text-indigo-400' },
    { text: 'ALL SYSTEMS OPERATIONAL • DIGITAL TWIN ONLINE', icon: ShieldCheck, color: 'text-cyan-300' },
  ];

  useEffect(() => {
    if (stepIndex < steps.length - 1) {
      const timer = setTimeout(() => {
        setStepIndex(prev => prev + 1);
      }, 400);
      return () => clearTimeout(timer);
    } else {
      const finishTimer = setTimeout(() => {
        onComplete();
      }, 700);
      return () => clearTimeout(finishTimer);
    }
  }, [stepIndex, onComplete]);

  if (skipped) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050b16] text-white font-mono p-6 select-none"
      >
        {/* Background grid */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a15_1px,transparent_1px),linear-gradient(to_bottom,#0f172a15_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none" />
        
        {/* Radar concentric circles */}
        <div className="absolute w-96 h-96 rounded-full border border-cyan-500/10 flex items-center justify-center pointer-events-none">
          <div className="w-64 h-64 rounded-full border border-cyan-500/15 flex items-center justify-center">
            <div className="w-32 h-32 rounded-full border border-cyan-500/20" />
          </div>
        </div>

        <div className="relative z-10 max-w-lg w-full flex flex-col items-center text-center">
          {/* Logo Badge */}
          <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mb-6 shadow-lg shadow-cyan-500/10">
            <Cpu className="w-8 h-8 text-cyan-400 animate-pulse" />
          </div>

          <h1 className="text-3xl font-extrabold tracking-wider text-slate-100 mb-2 font-sans">
            CIVIC<span className="text-cyan-400">TWIN</span>
          </h1>
          <p className="text-xs uppercase tracking-widest text-slate-400 mb-8">
            AI-Powered Digital Twin Platform for Smart Cities
          </p>

          {/* Terminal log window */}
          <div className="w-full bg-[#0b1424] border border-slate-800 rounded-xl p-5 shadow-2xl text-left mb-6 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2 mb-3">
              <div className="flex items-center space-x-2">
                <div className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
              </div>
              <span className="text-[10px] text-slate-500 uppercase tracking-wider">BOOT_STAGE: {stepIndex + 1}/{steps.length}</span>
            </div>

            {steps.slice(0, stepIndex + 1).map((step, idx) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center space-x-3 text-xs"
                >
                  <Icon className={`w-4 h-4 shrink-0 ${step.color}`} />
                  <span className={idx === stepIndex ? 'text-slate-100 font-semibold' : 'text-slate-400'}>
                    {step.text}
                  </span>
                </motion.div>
              );
            })}
          </div>

          {/* Progress bar */}
          <div className="w-full bg-slate-800/60 rounded-full h-1.5 overflow-hidden mb-4 border border-slate-700/40">
            <motion.div
              className="h-full bg-gradient-to-r from-cyan-500 to-indigo-500"
              initial={{ width: '0%' }}
              animate={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>

          <button
            onClick={() => {
              setSkipped(true);
              onComplete();
            }}
            className="text-[11px] text-slate-400 hover:text-cyan-400 transition-colors uppercase tracking-wider underline underline-offset-4 cursor-pointer mt-2"
          >
            Skip Initialization Sequence →
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
