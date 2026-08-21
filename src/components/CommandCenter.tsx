import React, { useState } from 'react';
import { CivicIssue, Sensor, Prediction, SystemMetrics, Alert } from '../types';
import { DigitalTwinMap } from './DigitalTwinMap';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowUpRight,
  Brain,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Droplet,
  Eye,
  Filter,
  Flame,
  Layers,
  Lightbulb,
  MapPin,
  Radio,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Timer,
  Trash2,
  TrendingDown,
  TrendingUp,
  Truck,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';

interface CommandCenterProps {
  issues: CivicIssue[];
  sensors: Sensor[];
  predictions: Prediction[];
  metrics: SystemMetrics;
  alerts: Alert[];
  onUpdateIssueStatus: (id: string, newStatus: CivicIssue['status']) => Promise<void>;
  onRunAiPrediction: () => Promise<void>;
  onNavigateToSimulator: () => void;
  onNavigateToCitizen: () => void;
}

export const CommandCenter: React.FC<CommandCenterProps> = ({
  issues,
  sensors,
  predictions,
  metrics,
  alerts,
  onUpdateIssueStatus,
  onRunAiPrediction,
  onNavigateToSimulator,
  onNavigateToCitizen,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedSeverity, setSelectedSeverity] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [highlightedIssueId, setHighlightedIssueId] = useState<string | null>(null);

  // Filter issues
  const filteredIssues = issues.filter(issue => {
    const matchesSearch =
      issue.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      issue.zone.toLowerCase().includes(searchQuery.toLowerCase()) ||
      issue.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || issue.category === selectedCategory;
    const matchesSeverity = selectedSeverity === 'ALL' || issue.severity === selectedSeverity;
    const matchesStatus = selectedStatus === 'ALL' || issue.status === selectedStatus;
    return matchesSearch && matchesCategory && matchesSeverity && matchesStatus;
  });

  const handleRunAi = async () => {
    setAnalyzingAi(true);
    try {
      await onRunAiPrediction();
    } finally {
      setTimeout(() => setAnalyzingAi(false), 600);
    }
  };

  const domainStatus = [
    {
      name: 'Road Health',
      health: '92%',
      stat: '1,284 km monitored',
      issues: issues.filter(i => i.category === 'Road Damage').length,
      icon: Truck,
      color: 'text-green-400',
    },
    {
      name: 'Waste Level',
      health: '68%',
      stat: '92 Smart Hubs',
      issues: issues.filter(i => i.category === 'Waste').length,
      icon: Trash2,
      color: 'text-amber-400',
    },
    {
      name: 'Air Quality',
      health: '42 AQI',
      stat: 'Nominal PM2.5',
      issues: 0,
      icon: Activity,
      color: 'text-cyan-400',
    },
    {
      name: 'Storm Drainage',
      health: '74%',
      stat: '412 km monitored',
      issues: issues.filter(i => i.category === 'Drainage').length,
      icon: Droplet,
      color: 'text-blue-400',
    },
    {
      name: 'Traffic Grid',
      health: '79%',
      stat: '148 Junctions',
      issues: issues.filter(i => i.category === 'Traffic').length,
      icon: Zap,
      color: 'text-indigo-400',
    },
    {
      name: 'Lighting & Power',
      health: '96%',
      stat: '24,000 Poles',
      issues: issues.filter(i => i.category === 'Streetlight').length,
      icon: Lightbulb,
      color: 'text-yellow-400',
    },
  ];

  return (
    <div className="space-y-4 pb-12">
      {/* 4 Core Metric KPI Blocks - Sleek Interface Style */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* City Health */}
        <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 backdrop-blur-md flex flex-col justify-center">
          <span className="text-xs text-slate-500 uppercase font-medium tracking-wide">City Health</span>
          <span className="text-2xl lg:text-3xl font-bold text-white mt-1">
            {metrics.city_health_score} <span className="text-xs font-normal text-slate-500">/ 100</span>
          </span>
          <span className="text-[11px] text-green-500 font-mono mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> +2.4% vs last week
          </span>
        </div>

        {/* Active Issues with red accent border */}
        <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 backdrop-blur-md flex flex-col justify-center border-l-4 border-l-red-500/60">
          <span className="text-xs text-slate-500 uppercase font-medium tracking-wide">Active Issues</span>
          <span className="text-2xl lg:text-3xl font-bold text-white mt-1">
            {issues.filter(i => i.status !== 'Resolved').length}
            <span className="text-xs font-normal text-red-400 uppercase ml-2 font-mono">
              +{issues.filter(i => i.severity === 'CRITICAL' && i.status !== 'Resolved').length} Critical
            </span>
          </span>
          <span className="text-[11px] text-slate-400 font-mono mt-1">
            Triage & Dispatch Active
          </span>
        </div>

        {/* IoT Sensors */}
        <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 backdrop-blur-md flex flex-col justify-center">
          <span className="text-xs text-slate-500 uppercase font-medium tracking-wide">IoT Sensors</span>
          <span className="text-2xl lg:text-3xl font-bold text-white mt-1 font-mono">
            {metrics.active_sensors.toLocaleString()}
          </span>
          <span className="text-[11px] text-cyan-400 font-mono mt-1">
            ● 99.8% Uptime Telemetry
          </span>
        </div>

        {/* Predictions */}
        <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 backdrop-blur-md flex flex-col justify-center">
          <span className="text-xs text-slate-500 uppercase font-medium tracking-wide">AI Predictions</span>
          <span className="text-2xl lg:text-3xl font-bold text-white mt-1 font-mono">
            {metrics.ai_predictions_count}
          </span>
          <span className="text-[11px] text-indigo-400 font-mono mt-1">
            92.4% Accuracy Index
          </span>
        </div>
      </div>

      {/* Main Grid: 8-col Map + 4-col AI & Sensor Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left 8 Cols: Digital Twin Map & Sub-Telemetry Bar */}
        <div className="lg:col-span-8 space-y-4 flex flex-col">
          {/* Map Container */}
          <div className="bg-slate-900/40 rounded-xl border border-slate-800 p-3 backdrop-blur-md relative flex flex-col">
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center">
                <span className="w-1 h-3.5 bg-cyan-500 rounded-full inline-block mr-2" />
                <h2 className="text-sm font-bold text-slate-100 tracking-tight uppercase font-mono">
                  Digital Twin Map: Infrastructure Heat
                </h2>
              </div>
              <span className="text-xs text-slate-400 font-mono hidden sm:inline">
                Live Spatial Mesh
              </span>
            </div>

            <DigitalTwinMap
              issues={issues}
              sensors={sensors}
              onUpdateIssueStatus={onUpdateIssueStatus}
              selectedIssueId={highlightedIssueId}
            />

            {/* Bottom Domain Telemetry Bar */}
            <div className="mt-3 pt-3 border-t border-slate-800/80 bg-slate-900/60 p-3 rounded-lg flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center space-x-6 overflow-x-auto py-1">
                {domainStatus.slice(0, 3).map((d, idx) => (
                  <div key={idx} className="text-left">
                    <div className="text-[10px] uppercase text-slate-500 font-mono mb-0.5">{d.name}</div>
                    <div className={`text-sm font-bold font-mono ${d.color}`}>{d.health}</div>
                  </div>
                ))}
                {domainStatus.slice(3, 6).map((d, idx) => (
                  <div key={idx + 3} className="text-left hidden sm:block">
                    <div className="text-[10px] uppercase text-slate-500 font-mono mb-0.5">{d.name}</div>
                    <div className={`text-sm font-bold font-mono ${d.color}`}>{d.health}</div>
                  </div>
                ))}
              </div>

              <button
                onClick={onNavigateToSimulator}
                className="bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold px-5 py-2 rounded-lg transition-colors uppercase tracking-wider cursor-pointer shadow-sm shadow-cyan-600/30"
              >
                Launch Simulator →
              </button>
            </div>
          </div>
        </div>

        {/* Right 4 Cols: AI Prediction Engine & Live Sensor Feed */}
        <aside className="lg:col-span-4 space-y-4 flex flex-col">
          {/* AI Prediction Engine Card */}
          <div className="bg-slate-900/40 rounded-xl border border-slate-800 p-4 backdrop-blur-md flex flex-col space-y-3 flex-1">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-sm font-bold flex items-center text-slate-100">
                <span className="w-1 h-3.5 bg-cyan-500 rounded-full inline-block mr-2" />
                AI Prediction Engine
              </h3>
              <button
                onClick={handleRunAi}
                disabled={analyzingAi}
                className="text-[10px] text-cyan-400 hover:text-cyan-300 font-mono uppercase tracking-wider cursor-pointer"
              >
                {analyzingAi ? 'Analyzing...' : 'Run AI'}
              </button>
            </div>

            <div className="space-y-3 overflow-y-auto max-h-[340px] pr-1">
              {predictions.slice(0, 3).map((pred, i) => {
                let badgeClass = 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400';
                let tagClass = 'bg-cyan-500/20 text-cyan-400';
                if (pred.risk_level === 'CRITICAL' || pred.risk_level === 'HIGH') {
                  badgeClass = 'bg-red-500/10 border-red-500/20 text-red-400';
                  tagClass = 'bg-red-500/20 text-red-400';
                } else if (pred.risk_level === 'MEDIUM') {
                  badgeClass = 'bg-amber-500/10 border-amber-500/20 text-amber-400';
                  tagClass = 'bg-amber-500/20 text-amber-400';
                }

                return (
                  <div key={pred.id} className={`p-3 rounded-lg border ${badgeClass} space-y-1.5 transition-all`}>
                    <div className="flex justify-between items-start">
                      <span className="text-xs font-bold">{pred.title}</span>
                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${tagClass}`}>
                        {pred.probability}% Prob.
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-tight">
                      {pred.reason} <strong className="text-slate-300">Action:</strong> {pred.recommendation}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Sensor Feed Card */}
          <div className="bg-slate-900/40 rounded-xl border border-slate-800 p-4 backdrop-blur-md overflow-hidden flex flex-col space-y-3">
            <h3 className="text-sm font-bold flex items-center text-slate-100">
              <span className="w-1 h-3.5 bg-blue-500 rounded-full inline-block mr-2" />
              Live Sensor Feed
            </h3>

            <div className="space-y-2 font-mono text-[10px]">
              {sensors.slice(0, 5).map((sensor) => {
                let valColor = 'text-cyan-400';
                if (sensor.status === 'CRITICAL' || sensor.status === 'ANOMALY') valColor = 'text-red-400 font-bold';
                else if (sensor.status === 'WARNING') valColor = 'text-amber-400';

                return (
                  <div key={sensor.id} className="flex justify-between text-slate-400 border-b border-slate-800/80 pb-1.5">
                    <span className="truncate max-w-[170px]">{sensor.id}: {sensor.name}</span>
                    <span className={valColor}>{sensor.value} {sensor.unit}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {/* Civic Priority Queue Table */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-4 backdrop-blur-md space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-3 border-b border-slate-800 gap-3">
          <div className="flex items-center">
            <span className="w-1 h-3.5 bg-cyan-500 rounded-full inline-block mr-2" />
            <h2 className="text-sm font-bold text-slate-100 tracking-tight uppercase font-mono">
              Civic Priority Queue
            </h2>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search issues, zones..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-slate-950 text-xs text-slate-200 pl-8 pr-3 py-1.5 rounded-lg border border-slate-800 focus:outline-none focus:border-cyan-500 w-44 sm:w-56"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-slate-950 text-xs text-slate-200 px-2.5 py-1.5 rounded-lg border border-slate-800 focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Sectors</option>
              <option value="Road Damage">Road Damage</option>
              <option value="Drainage">Drainage</option>
              <option value="Water">Water</option>
              <option value="Waste">Waste</option>
              <option value="Traffic">Traffic</option>
              <option value="Streetlight">Streetlight</option>
            </select>

            <select
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value)}
              className="bg-slate-950 text-xs text-slate-200 px-2.5 py-1.5 rounded-lg border border-slate-800 focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Severities</option>
              <option value="CRITICAL">Critical (P1)</option>
              <option value="HIGH">High (P2)</option>
              <option value="MEDIUM">Medium (P3)</option>
              <option value="LOW">Low (P4)</option>
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="bg-slate-950 text-xs text-slate-200 px-2.5 py-1.5 rounded-lg border border-slate-800 focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="Reported">Reported</option>
              <option value="Investigating">Investigating</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>
        </div>

        {/* Priority Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-[10px] uppercase tracking-wider text-slate-500 font-mono border-b border-slate-800 bg-slate-950/40">
                <th className="py-2.5 px-3">Priority</th>
                <th className="py-2.5 px-3">Civic Issue</th>
                <th className="py-2.5 px-3">Location & Zone</th>
                <th className="py-2.5 px-3">Severity</th>
                <th className="py-2.5 px-3">Impact</th>
                <th className="py-2.5 px-3">AI Score</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs font-sans">
              {filteredIssues.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500 font-mono text-xs">
                    No issues match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredIssues.map((issue) => (
                  <tr key={issue.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-2.5 px-3 font-mono font-bold">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] ${
                        issue.priority === 'P1' ? 'bg-red-500/20 text-red-400 border border-red-500/40' :
                        issue.priority === 'P2' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' :
                        issue.priority === 'P3' ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/40' :
                        'bg-slate-800 text-slate-400'
                      }`}>
                        {issue.priority}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 max-w-xs">
                      <div className="font-semibold text-slate-200 line-clamp-1">{issue.title}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{issue.category} • {issue.id}</div>
                    </td>

                    <td className="py-2.5 px-3 text-slate-400">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                        <span className="truncate max-w-[130px]">{issue.zone}</span>
                      </div>
                    </td>

                    <td className="py-2.5 px-3 font-semibold font-mono">
                      <span className={
                        issue.severity === 'CRITICAL' ? 'text-red-400' :
                        issue.severity === 'HIGH' ? 'text-amber-400' :
                        issue.severity === 'MEDIUM' ? 'text-yellow-400' : 'text-slate-400'
                      }>
                        {issue.severity}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 font-mono text-slate-300 text-[11px]">
                      {issue.affected_citizens.toLocaleString()}
                    </td>

                    <td className="py-2.5 px-3 font-mono font-bold">
                      <span className="text-cyan-400">{issue.ai_score}</span>
                      <span className="text-[10px] text-slate-600">/100</span>
                    </td>

                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        issue.status === 'Resolved' ? 'bg-green-950 text-green-300 border border-green-800' :
                        issue.status === 'In Progress' ? 'bg-amber-950 text-amber-300 border border-amber-800' :
                        issue.status === 'Assigned' ? 'bg-blue-950 text-blue-300 border border-blue-800' :
                        'bg-slate-800 text-slate-300 border border-slate-700'
                      }`}>
                        {issue.status}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end space-x-1.5">
                        <button
                          onClick={() => setHighlightedIssueId(issue.id)}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-medium transition-colors cursor-pointer"
                        >
                          <Eye className="w-3 h-3 inline text-cyan-400 mr-1" /> Map
                        </button>

                        <select
                          value={issue.status}
                          onChange={(e) => onUpdateIssueStatus(issue.id, e.target.value as CivicIssue['status'])}
                          className="bg-slate-950 text-[10px] text-slate-300 px-1.5 py-1 rounded border border-slate-800 focus:outline-none cursor-pointer"
                        >
                          <option value="Reported">Reported</option>
                          <option value="Investigating">Investigating</option>
                          <option value="Assigned">Assigned</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Resolved">Resolved</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
