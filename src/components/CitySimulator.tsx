import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { SimulationResult } from '../types';
import { api } from '../lib/api';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart2,
  CheckCircle2,
  Clock,
  CloudRain,
  Coins,
  Cpu,
  Droplet,
  Layers,
  MapPin,
  Play,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react';

interface CitySimulatorProps {
  onSimulationExecuted?: (result: SimulationResult) => void;
}

export const CitySimulator: React.FC<CitySimulatorProps> = ({ onSimulationExecuted }) => {
  // Input parameters
  const [drainage, setDrainage] = useState(70);
  const [rainfall, setRainfall] = useState(60);
  const [trafficOpt, setTrafficOpt] = useState(50);
  const [infrastructure, setInfrastructure] = useState(65);

  const [loading, setLoading] = useState(false);
  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>({
    id: 'SIM-INITIAL',
    scenario: 'Monsoon High Resilience Upgrade Plan',
    parameters: {
      drainageImprovement: 70,
      rainfall: 60,
      trafficOptimization: 50,
      infrastructureInvestment: 65,
    },
    before_metrics: {
      floodRisk: 78,
      trafficCongestion: 68,
      commuteTime: 42,
      drainageCapacity: 61,
      aqi: 145,
      emergencyResponseTime: 18.5,
    },
    after_metrics: {
      floodRisk: 31,
      trafficCongestion: 39,
      commuteTime: 28,
      drainageCapacity: 86,
      aqi: 112,
      emergencyResponseTime: 12.2,
    },
    impact: {
      floodReduction: 61,
      trafficReduction: 43,
      responseImprovement: 34,
      commuteSavedMin: 14,
      economicSavingLakhs: 18.5,
    },
    created_at: new Date().toISOString(),
  });

  const applyPreset = (name: string, d: number, r: number, t: number, i: number) => {
    setDrainage(d);
    setRainfall(r);
    setTrafficOpt(t);
    setInfrastructure(i);
  };

  const handleRunSimulation = async () => {
    setLoading(true);
    try {
      const result = await api.runSimulation({
        drainageImprovement: drainage,
        rainfall,
        trafficOptimization: trafficOpt,
        infrastructureInvestment: infrastructure,
        scenarioName: `Urban Policy Scenario [Drainage: ${drainage}%, Traffic: ${trafficOpt}%, Infra: ${infrastructure}%]`,
      });

      setSimulationResult(result);
      if (onSimulationExecuted) onSimulationExecuted(result);

      // Trigger confetti
      confetti({
        particleCount: 45,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#06b6d4', '#3b82f6', '#22c55e'],
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 max-w-[1720px] mx-auto pb-12">
      {/* Sleek Header */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5 backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center">
            <span className="w-1 h-4 bg-cyan-500 rounded-full inline-block mr-2" />
            <h1 className="text-lg md:text-xl font-bold text-white tracking-tight">
              What-If Urban Policy & Climate Simulator
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Simulate civil works, cloudburst weather conditions, and dynamic traffic intervention outcomes
          </p>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-950/60 p-1.5 rounded-xl border border-slate-800">
          <span className="text-[11px] text-slate-500 px-2 font-mono">Presets:</span>
          <button
            onClick={() => applyPreset('Monsoon Resilience', 85, 75, 45, 80)}
            className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-cyan-400 border border-slate-800 transition-colors cursor-pointer"
          >
            🌧️ Monsoon
          </button>
          <button
            onClick={() => applyPreset('Traffic Optimization', 40, 20, 90, 70)}
            className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-blue-400 border border-slate-800 transition-colors cursor-pointer"
          >
            🚦 Traffic
          </button>
          <button
            onClick={() => applyPreset('Smart Infrastructure', 90, 60, 85, 95)}
            className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-green-400 border border-slate-800 transition-colors cursor-pointer"
          >
            🏙️ Full Upgrade
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column: Parameter Sliders */}
        <div className="lg:col-span-5 bg-slate-900/40 border border-slate-800 rounded-xl p-5 backdrop-blur-md flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h2 className="text-xs font-bold text-slate-200 uppercase font-mono flex items-center">
                <span className="w-1 h-3 bg-cyan-500 mr-2" />
                Parameters Control
              </h2>
              <button
                onClick={() => {
                  setDrainage(50);
                  setRainfall(50);
                  setTrafficOpt(50);
                  setInfrastructure(50);
                }}
                className="text-[11px] text-slate-500 hover:text-cyan-400 flex items-center gap-1 font-mono cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>

            <div className="space-y-5 mt-4">
              {/* Drainage */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-300 flex items-center gap-1.5">
                    <Droplet className="w-3.5 h-3.5 text-cyan-400" /> Drainage Improvement
                  </span>
                  <span className="font-mono font-bold text-cyan-400">{drainage}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={drainage}
                  onChange={(e) => setDrainage(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>0% (As-is Silt Blocked)</span>
                  <span>100% (Desilted Culverts)</span>
                </div>
              </div>

              {/* Rainfall */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-300 flex items-center gap-1.5">
                    <CloudRain className="w-3.5 h-3.5 text-blue-400" /> Rainfall Intensity
                  </span>
                  <span className="font-mono font-bold text-blue-400">{rainfall}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={rainfall}
                  onChange={(e) => setRainfall(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-400"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>0% (Dry Baseline)</span>
                  <span>100% (Extreme Cloudburst)</span>
                </div>
              </div>

              {/* Traffic Optimization */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-300 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-indigo-400" /> Adaptive Signal Optimization
                  </span>
                  <span className="font-mono font-bold text-indigo-400">{trafficOpt}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={trafficOpt}
                  onChange={(e) => setTrafficOpt(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-400"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>0% (Fixed Timers)</span>
                  <span>100% (AI Dynamic Green Waves)</span>
                </div>
              </div>

              {/* Infrastructure */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-300 flex items-center gap-1.5">
                    <Coins className="w-3.5 h-3.5 text-amber-400" /> Budget Allocation
                  </span>
                  <span className="font-mono font-bold text-amber-400">{infrastructure}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={infrastructure}
                  onChange={(e) => setInfrastructure(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>0% (Routine)</span>
                  <span>100% (Modernization)</span>
                </div>
              </div>
            </div>
          </div>

          <button
            id="btn-run-simulation"
            onClick={handleRunSimulation}
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-sm shadow-cyan-600/30 flex items-center justify-center space-x-2 cursor-pointer"
          >
            {loading ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Running Simulation...</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Run What-If Simulation</span>
              </>
            )}
          </button>
        </div>

        {/* Right Column: Simulation Results */}
        <div className="lg:col-span-7 space-y-4">
          {simulationResult && (
            <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5 backdrop-blur-md space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center">
                  <span className="w-1 h-3.5 bg-green-500 rounded-full inline-block mr-2" />
                  <h2 className="text-sm font-bold text-slate-100 uppercase font-mono">
                    Simulation Projected Impact
                  </h2>
                </div>
                <span className="text-[10px] font-mono bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-2 py-0.5 rounded">
                  Calculated
                </span>
              </div>

              {/* 3 Major Impact Metrics */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 text-center">
                  <div className="text-2xl font-bold text-cyan-400 font-mono">
                    {simulationResult.impact.floodReduction}%
                  </div>
                  <div className="text-[10px] font-medium text-slate-400 uppercase tracking-wider mt-0.5">
                    Lower Flood Risk
                  </div>
                </div>

                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 text-center">
                  <div className="text-2xl font-bold text-indigo-400 font-mono">
                    {simulationResult.impact.trafficReduction}%
                  </div>
                  <div className="text-[10px] font-medium text-slate-400 uppercase tracking-wider mt-0.5">
                    Lower Congestion
                  </div>
                </div>

                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 text-center">
                  <div className="text-2xl font-bold text-green-400 font-mono">
                    {simulationResult.impact.responseImprovement}%
                  </div>
                  <div className="text-[10px] font-medium text-slate-400 uppercase tracking-wider mt-0.5">
                    Faster Response
                  </div>
                </div>
              </div>

              {/* Before vs After Comparison Bars */}
              <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="text-xs font-mono text-slate-400 uppercase tracking-wider">
                  Before vs After Policy Comparison
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                    <div className="flex justify-between text-slate-300 mb-1.5">
                      <span>Flood Risk</span>
                      <span className="font-mono">
                        <span className="text-red-400 line-through mr-2">{simulationResult.before_metrics.floodRisk}%</span>
                        <span className="text-green-400 font-bold">{simulationResult.after_metrics.floodRisk}%</span>
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                      <div className="bg-green-500 h-full" style={{ width: `${simulationResult.after_metrics.floodRisk}%` }} />
                    </div>
                  </div>

                  <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                    <div className="flex justify-between text-slate-300 mb-1.5">
                      <span>Traffic Congestion</span>
                      <span className="font-mono">
                        <span className="text-red-400 line-through mr-2">{simulationResult.before_metrics.trafficCongestion}%</span>
                        <span className="text-indigo-400 font-bold">{simulationResult.after_metrics.trafficCongestion}%</span>
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                      <div className="bg-indigo-500 h-full" style={{ width: `${simulationResult.after_metrics.trafficCongestion}%` }} />
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3 flex items-center justify-between text-xs">
                  <span className="text-slate-300">
                    Projected Daily Economic Saving: <strong className="text-amber-400 font-mono">₹{simulationResult.impact.economicSavingLakhs} Lakh / day</strong>
                  </span>
                  <span className="text-green-400 font-mono text-[11px]">
                    ✓ Commute -{simulationResult.impact.commuteSavedMin} mins
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
