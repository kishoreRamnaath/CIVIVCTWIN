import React, { useState } from 'react';
import { CivicIssue } from '../types';
import {
  MapPin,
  Search,
  X,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Sparkles,
  TrendingUp,
  Building,
  ShieldCheck
} from 'lucide-react';

interface StateProblemMatrixModalProps {
  isOpen: boolean;
  onClose: () => void;
  issues: CivicIssue[];
  onFlyToIssue: (issue: CivicIssue) => void;
  onAskAiAboutProblem: (problemTitle: string) => void;
}

interface DistrictStat {
  district: string;
  state: string;
  zones: string;
  healthScore: number;
  totalIssues: number;
  criticalIssues: number;
  primaryConcern: string;
  lat: number;
  lng: number;
}

const TAMIL_NADU_DISTRICTS: DistrictStat[] = [
  {
    district: 'Chennai Metropolitan Corporation',
    state: 'Tamil Nadu',
    zones: 'Zones 1 - 15 (Velachery, T. Nagar, OMR, Anna Nagar, Guindy, Marina)',
    healthScore: 84,
    totalIssues: 10,
    criticalIssues: 4,
    primaryConcern: 'Monsoonal Stormwater Culvert Blockage & IT Corridor Traffic Congestion',
    lat: 13.0827,
    lng: 80.2707,
  },
  {
    district: 'Coimbatore Corporation',
    state: 'Tamil Nadu',
    zones: 'East, West, North, South, Central Wards',
    healthScore: 89,
    totalIssues: 5,
    criticalIssues: 1,
    primaryConcern: 'Industrial Effluent Monitoring in Noyyal River Basin & Avinashi Road Congestion',
    lat: 11.0168,
    lng: 76.9558,
  },
  {
    district: 'Madurai Corporation',
    state: 'Tamil Nadu',
    zones: 'Vaigai Riverbank, Meenakshi Heritage Ring',
    healthScore: 86,
    totalIssues: 4,
    criticalIssues: 1,
    primaryConcern: 'Heritage Zone Solid Waste Segregation & Sump Desilting',
    lat: 9.9252,
    lng: 78.1198,
  },
  {
    district: 'Tiruchirappalli (Trichy)',
    state: 'Tamil Nadu',
    zones: 'Kaveri Basin, Srirangam & Golden Rock',
    healthScore: 91,
    totalIssues: 3,
    criticalIssues: 0,
    primaryConcern: 'Underground Sewerage System Pipe Replacement & Smart Meter Rollout',
    lat: 10.7905,
    lng: 78.7047,
  },
  {
    district: 'Salem Corporation',
    state: 'Tamil Nadu',
    zones: 'Steel Plant Ward, Hasthampatti & Suramangalam',
    healthScore: 88,
    totalIssues: 3,
    criticalIssues: 0,
    primaryConcern: 'Particulate Matter Emissions near Industrial Sump & Ring Road Widening',
    lat: 11.6643,
    lng: 78.1460,
  }
];

export const StateProblemMatrixModal: React.FC<StateProblemMatrixModalProps> = ({
  isOpen,
  onClose,
  issues,
  onFlyToIssue,
  onAskAiAboutProblem,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTab, setSelectedTab] = useState<'chennai_zones' | 'tamil_nadu_districts'>('chennai_zones');

  if (!isOpen) return null;

  const filteredIssues = issues.filter(issue => {
    const q = searchTerm.toLowerCase();
    return (
      issue.title.toLowerCase().includes(q) ||
      issue.zone.toLowerCase().includes(q) ||
      issue.category.toLowerCase().includes(q) ||
      issue.severity.toLowerCase().includes(q) ||
      issue.recommended_action.toLowerCase().includes(q)
    );
  });

  const filteredDistricts = TAMIL_NADU_DISTRICTS.filter(d => {
    const q = searchTerm.toLowerCase();
    return (
      d.district.toLowerCase().includes(q) ||
      d.primaryConcern.toLowerCase().includes(q) ||
      d.zones.toLowerCase().includes(q)
    );
  });

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in font-sans">
      <div className="relative w-full max-w-4xl h-[700px] bg-[#070e1d] border border-cyan-800/60 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#0b1528] shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-600 to-indigo-600 flex items-center justify-center shadow-lg text-white">
              <Building className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-wide">
                  State & Chennai Corporation Problem Search Engine
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  Tamil Nadu Civic Matrix
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Search urban issues by State, District, Greater Chennai Corporation Zone, or Severity
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar & Mode Switcher */}
        <div className="p-5 border-b border-slate-800/80 bg-[#091122] flex flex-col md:flex-row gap-3 items-center justify-between shrink-0">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-cyan-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by state, district, Chennai zone (e.g. Velachery, T. Nagar, OMR, Water, Flooding)..."
              className="w-full bg-slate-900 border border-slate-700 focus:border-cyan-500 rounded-xl pl-10 pr-4 py-2 text-xs md:text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 shrink-0">
            <button
              onClick={() => setSelectedTab('chennai_zones')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                selectedTab === 'chennai_zones'
                  ? 'bg-cyan-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Chennai Hotspots ({issues.length})
            </button>
            <button
              onClick={() => setSelectedTab('tamil_nadu_districts')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                selectedTab === 'tamil_nadu_districts'
                  ? 'bg-cyan-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Tamil Nadu Districts ({TAMIL_NADU_DISTRICTS.length})
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {selectedTab === 'chennai_zones' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredIssues.map((issue) => (
                <div
                  key={issue.id}
                  className="bg-[#0b1424] border border-slate-800 hover:border-cyan-500/50 rounded-xl p-4 transition-all hover:shadow-xl flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                        issue.severity === 'CRITICAL'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      }`}>
                        {issue.priority} • {issue.severity}
                      </span>
                      <span className="text-xs font-mono text-cyan-400">
                        AI Score: {issue.ai_score}/100
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-white leading-snug">
                      {issue.title}
                    </h4>

                    <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      {issue.zone}
                    </p>

                    <p className="text-xs text-slate-300 mt-2 line-clamp-2 bg-slate-900/60 p-2 rounded-lg border border-slate-800/80">
                      {issue.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                    <button
                      onClick={() => {
                        onFlyToIssue(issue);
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      Fly to Map
                    </button>

                    <button
                      onClick={() => {
                        onAskAiAboutProblem(`Analyze the problem "${issue.title}" in ${issue.zone} and recommend immediate actions.`);
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/40 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                      AI Diagnose
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredDistricts.map((dist, idx) => (
                <div
                  key={idx}
                  className="bg-[#0b1424] border border-slate-800 hover:border-cyan-500/40 rounded-xl p-4 transition-all"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3 mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-base font-bold text-white">
                          {dist.district}
                        </h4>
                        <span className="text-xs px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700 font-mono">
                          {dist.state}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {dist.zones}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 font-mono text-xs">
                      <div className="bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
                        <span className="text-slate-400">Civic Health: </span>
                        <strong className="text-emerald-400">{dist.healthScore}/100</strong>
                      </div>
                      <div className="bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
                        <span className="text-slate-400">Critical P1s: </span>
                        <strong className="text-rose-400">{dist.criticalIssues}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-slate-300 flex items-start gap-2 bg-slate-900/50 p-2.5 rounded-lg border border-slate-800">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-slate-200">State Priority Concern: </strong>
                      {dist.primaryConcern}
                    </div>
                  </div>

                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      onClick={() => {
                        onAskAiAboutProblem(`Provide a comprehensive state civic audit and remediation strategy for ${dist.district}, Tamil Nadu.`);
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      State AI Advisory
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
