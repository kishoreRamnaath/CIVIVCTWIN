import React, { useState } from 'react';
import { api } from '../lib/api';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  CloudRain,
  Database,
  Droplet,
  Flame,
  Radio,
  RefreshCw,
  RotateCcw,
  Shield,
  Sparkles,
  Zap,
} from 'lucide-react';

interface AdminPortalProps {
  onRefreshData: () => Promise<void>;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({ onRefreshData }) => {
  const [triggering, setTriggering] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleTriggerAnomaly = async (type: string, name: string) => {
    setTriggering(type);
    setFeedback(null);
    try {
      await api.triggerSensorAnomaly(type);
      setFeedback(`✓ Injected real-time ${name} anomaly across IoT mesh!`);
      await onRefreshData();
    } catch (err) {
      console.error(err);
    } finally {
      setTriggering(null);
    }
  };

  const handleReset = async () => {
    if (!confirm('Reset all civic issues, sensors, and predictions to default seed state?')) return;
    setResetting(true);
    setFeedback(null);
    try {
      await api.resetDatabase();
      setFeedback('✓ Database successfully restored to pristine demonstration seed!');
      await onRefreshData();
    } catch (err) {
      console.error(err);
    } finally {
      setResetting(false);
    }
  };

  const scenarios = [
    {
      id: 'drainage',
      name: 'Monsoon Cloudburst / Culvert Flooding',
      desc: 'Simulates 95mm/hr cloudburst at Zone 4 causing drainage sensor level surge to 98% critical.',
      icon: CloudRain,
      color: 'text-blue-400',
    },
    {
      id: 'water',
      name: 'Main Feeder Pipeline Burst',
      desc: 'Simulates sudden pressure drop from 4.2 bar to 0.8 bar triggering AI leakage triage.',
      icon: Droplet,
      color: 'text-cyan-400',
    },
    {
      id: 'traffic',
      name: 'Peak Junction Gridlock Surge',
      desc: 'Simulates sensor traffic flow spike at Sector 4 Ring Road to 142 vehicles/min.',
      icon: Zap,
      color: 'text-amber-400',
    },
    {
      id: 'aqi',
      name: 'Industrial Air Pollution Hazard',
      desc: 'Simulates AQI sensor spike exceeding 380 PM2.5 in Industrial Zone 2.',
      icon: Activity,
      color: 'text-red-400',
    },
  ];

  return (
    <div className="space-y-4 max-w-[1720px] mx-auto pb-12">
      {/* Admin Header */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5 backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center">
            <span className="w-1 h-4 bg-cyan-500 rounded-full inline-block mr-2" />
            <h1 className="text-lg md:text-xl font-bold text-white tracking-tight">
              Administrative Telemetry Controls
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Inject live IoT anomalies, simulate extreme urban events, and test real-time AI alert propagation
          </p>
        </div>

        <button
          onClick={handleReset}
          disabled={resetting}
          className="flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-rose-300 border border-slate-800 text-xs font-semibold transition-all cursor-pointer self-start md:self-auto font-mono"
        >
          <RotateCcw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
          <span>Reset Demo Database</span>
        </button>
      </div>

      {feedback && (
        <div className="bg-emerald-950/40 border border-emerald-500/30 p-3.5 rounded-xl text-emerald-300 text-xs font-mono flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Live Anomaly Injection Grid */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5 backdrop-blur-md space-y-4">
        <h2 className="text-xs font-bold text-slate-200 uppercase font-mono flex items-center">
          <span className="w-1 h-3 bg-cyan-500 mr-2" />
          1-Click Live Anomaly Injectors
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {scenarios.map((sc) => {
            const Icon = sc.icon;
            const isRunning = triggering === sc.id;

            return (
              <div
                key={sc.id}
                className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-3 hover:border-slate-700 transition-all"
              >
                <div className="flex items-start space-x-3">
                  <div className={`p-2 rounded-lg bg-slate-900 border border-slate-800 ${sc.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-100">{sc.name}</h3>
                    <p className="text-[11px] text-slate-400 mt-1 leading-tight">{sc.desc}</p>
                  </div>
                </div>

                <button
                  onClick={() => handleTriggerAnomaly(sc.id, sc.name)}
                  disabled={isRunning}
                  className="w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-cyan-400 hover:text-cyan-300 text-xs font-bold font-mono uppercase tracking-wider transition-all flex items-center justify-center space-x-2 cursor-pointer"
                >
                  {isRunning ? (
                    <>
                      <div className="w-3 h-3 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
                      <span>Injecting...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5" />
                      <span>Inject Anomaly</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
