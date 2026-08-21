import React from 'react';
import { FirestoreCitizenReport } from '../lib/firestoreReports';
import {
  FileText,
  Clock,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Layers,
  MapPin,
  TrendingUp,
} from 'lucide-react';

interface AdminStatsCardsProps {
  reports: FirestoreCitizenReport[];
  activeCategoryFilter: string;
  onSelectCategoryFilter: (category: string) => void;
  activeStatusFilter: string;
  onSelectStatusFilter: (status: string) => void;
}

export const AdminStatsCards: React.FC<AdminStatsCardsProps> = ({
  reports,
  activeCategoryFilter,
  onSelectCategoryFilter,
  activeStatusFilter,
  onSelectStatusFilter,
}) => {
  const total = reports.length;
  const pending = reports.filter((r) => r.status === 'Pending').length;
  const inProgress = reports.filter((r) => r.status === 'In Progress').length;
  const resolved = reports.filter((r) => r.status === 'Resolved').length;

  const critical = reports.filter((r) => r.severity === 'CRITICAL').length;
  const high = reports.filter((r) => r.severity === 'HIGH').length;

  // Category counts
  const categoryCounts = {
    'Road Damage': reports.filter((r) => r.category === 'Road Damage').length,
    Drainage: reports.filter((r) => r.category === 'Drainage').length,
    Waste: reports.filter((r) => r.category === 'Waste').length,
    Streetlight: reports.filter((r) => r.category === 'Streetlight').length,
    Traffic: reports.filter((r) => r.category === 'Traffic').length,
    Water: reports.filter((r) => r.category === 'Water').length,
  };

  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* 4 Primary Metric Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* 1. Total Reports */}
        <div
          onClick={() => onSelectStatusFilter('ALL')}
          className={`p-4.5 rounded-2xl bg-slate-900/60 border transition-all cursor-pointer backdrop-blur-md relative overflow-hidden ${
            activeStatusFilter === 'ALL'
              ? 'border-cyan-500/80 shadow-lg shadow-cyan-500/10 bg-slate-900/90'
              : 'border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 font-mono uppercase tracking-wider">
              Total Citizen Reports
            </span>
            <div className="w-8 h-8 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-white font-space">{total}</span>
            <span className="text-[11px] font-mono text-cyan-400 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> Live Firestore
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Across all 15 Greater Chennai Zones</p>
        </div>

        {/* 2. Pending Reports */}
        <div
          onClick={() => onSelectStatusFilter('Pending')}
          className={`p-4.5 rounded-2xl bg-slate-900/60 border transition-all cursor-pointer backdrop-blur-md relative overflow-hidden ${
            activeStatusFilter === 'Pending'
              ? 'border-amber-500/80 shadow-lg shadow-amber-500/10 bg-slate-900/90'
              : 'border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-400 font-mono uppercase tracking-wider">
              Pending Triage
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-amber-400 font-space">{pending}</span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
              Needs Dispatch
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Awaiting field inspection & assignment</p>
        </div>

        {/* 3. In Progress (Active) Reports */}
        <div
          onClick={() => onSelectStatusFilter('In Progress')}
          className={`p-4.5 rounded-2xl bg-slate-900/60 border transition-all cursor-pointer backdrop-blur-md relative overflow-hidden ${
            activeStatusFilter === 'In Progress'
              ? 'border-blue-500/80 shadow-lg shadow-blue-500/10 bg-slate-900/90'
              : 'border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-blue-400 font-mono uppercase tracking-wider">
              Active / In Progress
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-blue-400 font-space">{inProgress}</span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30">
              Crew Deployed
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Under active municipal repair / restoration</p>
        </div>

        {/* 4. Resolved Reports */}
        <div
          onClick={() => onSelectStatusFilter('Resolved')}
          className={`p-4.5 rounded-2xl bg-slate-900/60 border transition-all cursor-pointer backdrop-blur-md relative overflow-hidden ${
            activeStatusFilter === 'Resolved'
              ? 'border-emerald-500/80 shadow-lg shadow-emerald-500/10 bg-slate-900/90'
              : 'border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-400 font-mono uppercase tracking-wider">
              Resolved Reports
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-emerald-400 font-space">{resolved}</span>
            <span className="text-[11px] font-mono text-emerald-400 font-bold">
              {resolutionRate}% Rate
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Verified resolved with work closure</p>
        </div>
      </div>

      {/* Category Distribution Quick Filters */}
      <div className="p-4 bg-slate-900/40 border border-slate-800 rounded-2xl backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center space-x-2 text-xs font-semibold text-slate-300 font-mono">
          <Layers className="w-4 h-4 text-amber-400" />
          <span>CIVIC ISSUE CATEGORIES:</span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onSelectCategoryFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold font-mono transition-all cursor-pointer ${
              activeCategoryFilter === 'ALL'
                ? 'bg-white text-slate-950 shadow-md font-bold'
                : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            All Categories ({total})
          </button>

          <button
            type="button"
            onClick={() => onSelectCategoryFilter('Road Damage')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold font-mono transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeCategoryFilter === 'Road Damage'
                ? 'bg-orange-500 text-slate-950 shadow-md font-bold'
                : 'bg-slate-950 border border-slate-800 text-orange-400 hover:bg-orange-500/10'
            }`}
          >
            <span>🚧 Road Damage ({categoryCounts['Road Damage']})</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectCategoryFilter('Drainage')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold font-mono transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeCategoryFilter === 'Drainage'
                ? 'bg-blue-500 text-slate-950 shadow-md font-bold'
                : 'bg-slate-950 border border-slate-800 text-blue-400 hover:bg-blue-500/10'
            }`}
          >
            <span>🌊 Drainage ({categoryCounts['Drainage']})</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectCategoryFilter('Waste')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold font-mono transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeCategoryFilter === 'Waste'
                ? 'bg-emerald-500 text-slate-950 shadow-md font-bold'
                : 'bg-slate-950 border border-slate-800 text-emerald-400 hover:bg-emerald-500/10'
            }`}
          >
            <span>🗑️ Waste & Garbage ({categoryCounts['Waste']})</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectCategoryFilter('Streetlight')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold font-mono transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeCategoryFilter === 'Streetlight'
                ? 'bg-yellow-500 text-slate-950 shadow-md font-bold'
                : 'bg-slate-950 border border-slate-800 text-yellow-400 hover:bg-yellow-500/10'
            }`}
          >
            <span>⚡ Streetlights ({categoryCounts['Streetlight']})</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectCategoryFilter('Traffic')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold font-mono transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeCategoryFilter === 'Traffic'
                ? 'bg-purple-500 text-slate-950 shadow-md font-bold'
                : 'bg-slate-950 border border-slate-800 text-purple-400 hover:bg-purple-500/10'
            }`}
          >
            <span>🚦 Traffic ({categoryCounts['Traffic']})</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectCategoryFilter('Water')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold font-mono transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeCategoryFilter === 'Water'
                ? 'bg-cyan-500 text-slate-950 shadow-md font-bold'
                : 'bg-slate-950 border border-slate-800 text-cyan-400 hover:bg-cyan-500/10'
            }`}
          >
            <span>💧 Water Supply ({categoryCounts['Water']})</span>
          </button>
        </div>
      </div>
    </div>
  );
};
