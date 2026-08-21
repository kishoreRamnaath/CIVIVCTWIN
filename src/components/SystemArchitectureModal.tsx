import React from 'react';
import {
  Activity,
  ArrowRight,
  Brain,
  CheckCircle,
  Cpu,
  Database,
  Layers,
  MapPin,
  Radio,
  Send,
  Shield,
  Sliders,
  Sparkles,
  Users,
  Wrench,
  X,
  Zap,
} from 'lucide-react';

interface SystemArchitectureModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SystemArchitectureModal: React.FC<SystemArchitectureModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-md transition-opacity"
      />

      <div className="relative bg-[#0b1424] border border-cyan-500/40 rounded-2xl max-w-4xl w-full p-6 shadow-2xl z-10 space-y-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-wide flex items-center gap-2">
                CIVICTWIN SYSTEM ARCHITECTURE & DATA PIPELINE
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-950 text-cyan-300 border border-cyan-800">
                  SIH WORKFLOW
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                End-to-End Data Pipeline from Citizen Ingestion to Municipal Predictive Dispatch
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4-Stage Architectural Pipeline */}
        <div className="space-y-4">
          {/* Stage 1: Ingestion */}
          <div className="bg-[#070e1d] border border-slate-800 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-cyan-400 font-mono flex items-center gap-1.5">
                <Radio className="w-4 h-4" /> 1. MULTI-SOURCE INGESTION LAYER
              </span>
              <span className="text-[10px] text-slate-400 font-mono">12,842 IoT Sensors + Public App</span>
            </div>
            <p className="text-xs text-slate-300">
              Collects real-time water levels (culverts), pipeline pressure (bar), traffic speeds (km/h), vibration sensors (roads), and geo-tagged citizen mobile complaints with photographic evidence.
            </p>
          </div>

          <div className="flex justify-center text-cyan-400">
            <ArrowRight className="w-5 h-5 rotate-90" />
          </div>

          {/* Stage 2: AI Risk Scoring & Clustering */}
          <div className="bg-[#070e1d] border border-indigo-500/40 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-400 font-mono flex items-center gap-1.5">
                <Brain className="w-4 h-4" /> 2. AI MULTI-FACTOR RISK ENGINE & CLUSTERING
              </span>
              <span className="text-[10px] text-indigo-300 font-mono">Formula: Severity × Impact × Risk × Urgency</span>
            </div>
            <p className="text-xs text-slate-300">
              Merges duplicate complaints within 350m radius into single verified nodes. Dynamically calculates AI Risk Score (0-100) and assigns P1-P4 priority using live sensor anomaly cross-validation.
            </p>
          </div>

          <div className="flex justify-center text-indigo-400">
            <ArrowRight className="w-5 h-5 rotate-90" />
          </div>

          {/* Stage 3: Digital Twin & What-If Simulation */}
          <div className="bg-[#070e1d] border border-emerald-500/40 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-400 font-mono flex items-center gap-1.5">
                <Sliders className="w-4 h-4" /> 3. DIGITAL TWIN GIS MESH & WHAT-IF SIMULATOR
              </span>
              <span className="text-[10px] text-emerald-300 font-mono">Real-Time Leaflet + Mathematical Physics</span>
            </div>
            <p className="text-xs text-slate-300">
              Renders live city infrastructure state on spatial coordinates. Allows municipal engineers to adjust drainage, cloudburst rainfall, and traffic variables to forecast outcomes before ground spending.
            </p>
          </div>

          <div className="flex justify-center text-emerald-400">
            <ArrowRight className="w-5 h-5 rotate-90" />
          </div>

          {/* Stage 4: Decision & Dispatch */}
          <div className="bg-[#070e1d] border border-amber-500/40 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-400 font-mono flex items-center gap-1.5">
                <Wrench className="w-4 h-4" /> 4. MUNICIPAL ACTION & SLA MONITORING
              </span>
              <span className="text-[10px] text-amber-300 font-mono">1-Click Dispatch + Citizen Feedback</span>
            </div>
            <p className="text-xs text-slate-300">
              Enables field crew assignment, workflow progress tracking, emergency alerts broadcasting, and SLA compliance monitoring across all civic utility departments.
            </p>
          </div>
        </div>

        {/* SIH Hackathon Value Proposition Box */}
        <div className="bg-gradient-to-r from-cyan-950/40 to-indigo-950/40 border border-slate-700/80 rounded-xl p-4 text-xs space-y-2">
          <div className="font-bold text-cyan-300 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            WHY CIVICTWIN WINS: SMART CITY INNOVATION
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-slate-300 pt-1">
            <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
              <strong className="text-slate-100 block mb-1">1. Proactive vs Reactive</strong>
              Predicts culvert floods & road cratering 48 hours before physical disaster.
            </div>
            <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
              <strong className="text-slate-100 block mb-1">2. Zero Duplicate Waste</strong>
              AI clustering turns 34 fragmented complaints into 1 prioritized work order.
            </div>
            <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
              <strong className="text-slate-100 block mb-1">3. Risk-Free Simulation</strong>
              What-If simulator tests flood walls & traffic timings before budget commitment.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
