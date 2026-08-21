import React, { useState } from 'react';
import { CivicIssue, Sensor, Alert, CitizenReport, User } from '../types';
import { DigitalTwinMap } from './DigitalTwinMap';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Compass,
  Cpu,
  Droplet,
  Eye,
  FileText,
  Filter,
  Flame,
  Layers,
  MapPin,
  Maximize2,
  Navigation,
  Radio,
  RefreshCw,
  Search,
  Send,
  Shield,
  Sparkles,
  Truck,
  Users,
  Wrench,
} from 'lucide-react';

interface CivicDepartmentViewProps {
  user: User;
  issues: CivicIssue[];
  sensors: Sensor[];
  alerts: Alert[];
  citizenReports: CitizenReport[];
  onUpdateIssueStatus: (id: string, newStatus: CivicIssue['status']) => Promise<void>;
  onNavigateToCitizenReports: () => void;
}

export const CivicDepartmentView: React.FC<CivicDepartmentViewProps> = ({
  user,
  issues,
  sensors,
  alerts,
  citizenReports,
  onUpdateIssueStatus,
  onNavigateToCitizenReports,
}) => {
  // Filter issues for Civic Infrastructure (Roads, Drainage, Water, Waste)
  const civicIssues = issues.filter(
    (i) =>
      i.category === 'Road Damage' ||
      i.category === 'Drainage' ||
      i.category === 'Water' ||
      i.category === 'Waste'
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  // Site Visit Mode state: when an issue is selected for site inspection
  const [activeSiteIssue, setActiveSiteIssue] = useState<CivicIssue | null>(
    civicIssues.length > 0 ? civicIssues[0] : null
  );
  const [siteInspectionNotes, setSiteInspectionNotes] = useState('');
  const [inspectionCompleted, setInspectionCompleted] = useState(false);

  const filteredCivicIssues = civicIssues.filter((i) => {
    const matchesSearch =
      i.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      i.zone.toLowerCase().includes(searchQuery.toLowerCase()) ||
      i.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || i.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const civicSensors = sensors.filter(
    (s) =>
      s.type === 'smart_drain_flow' ||
      s.type === 'smart_water_pressure' ||
      s.type === 'smart_waste_bin'
  );

  const civicCitizenReports = citizenReports.filter(
    (r) =>
      r.issue_type === 'Road Damage' ||
      r.issue_type === 'Drainage' ||
      r.issue_type === 'Water' ||
      r.issue_type === 'Waste'
  );

  // When visiting a specific site, find all citizen reports belonging to this site / location
  const siteSpecificReports = activeSiteIssue
    ? citizenReports.filter(
        (r) =>
          r.location.toLowerCase().includes(activeSiteIssue.zone.toLowerCase()) ||
          activeSiteIssue.title.toLowerCase().includes(r.issue_type.toLowerCase()) ||
          (r.problem_statement &&
            r.problem_statement.toLowerCase().includes(activeSiteIssue.category.toLowerCase()))
      )
    : [];

  const handleCompleteSiteInspection = async (newStatus: CivicIssue['status']) => {
    if (!activeSiteIssue) return;
    await onUpdateIssueStatus(activeSiteIssue.id, newStatus);
    setInspectionCompleted(true);
    setTimeout(() => setInspectionCompleted(false), 4000);
  };

  return (
    <div className="space-y-4 max-w-[1720px] mx-auto pb-12">
      {/* Department Header */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-5 bg-gradient-to-b from-[#ff7a3d] to-[#ffb088] rounded-full inline-block" />
            <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight font-space">
              PWD Civil Engineering & Site Inspection Division
            </h1>
            <span className="px-2 py-0.5 rounded text-[10px] font-ibm font-bold bg-[#ff7a3d]/10 text-[#ff7a3d] border border-[#ff7a3d]/30">
              Greater Chennai Corporation Works
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Site-specific civil engineering audits, road surface profiling, stormwater culvert inspections, and on-site repair crew orchestration.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="bg-slate-950/80 px-3 py-1.5 rounded-lg border border-slate-800 text-xs font-ibm">
            <span className="text-slate-500">Chief Engineer: </span>
            <span className="text-[#ff7a3d] font-bold">{user.name}</span>
          </div>
          <button
            onClick={onNavigateToCitizenReports}
            className="px-3.5 py-1.5 rounded-lg bg-[#ff7a3d]/10 hover:bg-[#ff7a3d]/20 text-[#ff7a3d] border border-[#ff7a3d]/30 text-xs font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Citizen Civic Reports ({civicCitizenReports.length})</span>
          </button>
        </div>
      </div>

      {/* 4 Civic KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 backdrop-blur-md">
          <span className="text-xs text-slate-500 uppercase font-medium">Road Network Health</span>
          <div className="text-2xl font-bold text-white mt-1 flex items-center gap-2">
            <span>92.6%</span>
            <Truck className="w-4 h-4 text-[#ff7a3d]" />
          </div>
          <span className="text-[11px] text-slate-400 font-ibm mt-1 block">1,280 km Monitored</span>
        </div>

        <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 backdrop-blur-md border-l-4 border-l-[#ff7a3d]/80">
          <span className="text-xs text-slate-500 uppercase font-medium">Civil Flagged Sites</span>
          <div className="text-2xl font-bold text-white mt-1">
            {civicIssues.length}
            <span className="text-xs font-normal text-red-400 ml-2 font-ibm">
              ({civicIssues.filter((i) => i.severity === 'CRITICAL').length} Critical)
            </span>
          </div>
          <span className="text-[11px] text-[#ff7a3d] font-ibm mt-1 block">Requiring Site Visit</span>
        </div>

        <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 backdrop-blur-md">
          <span className="text-xs text-slate-500 uppercase font-medium">Stormwater Culverts</span>
          <div className="text-2xl font-bold text-white mt-1 flex items-center gap-2">
            <span>412 km</span>
            <Droplet className="w-4 h-4 text-blue-400" />
          </div>
          <span className="text-[11px] text-green-400 font-ibm mt-1 block">94% Drainage Clearance</span>
        </div>

        <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 backdrop-blur-md">
          <span className="text-xs text-slate-500 uppercase font-medium">Citizen Civic Reports</span>
          <div className="text-2xl font-bold text-white mt-1 flex items-center gap-2">
            <span>{civicCitizenReports.length}</span>
            <Users className="w-4 h-4 text-cyan-400" />
          </div>
          <span className="text-[11px] text-cyan-400 font-ibm mt-1 block">Verified & Clustered</span>
        </div>
      </div>

      {/* Main Split: Site List vs Dedicated "Site Visit & Inspection View" */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: List of Civic Problem Sites */}
        <div className="lg:col-span-4 bg-slate-900/50 border border-slate-800 rounded-xl p-5 backdrop-blur-md space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-xs font-bold text-white uppercase font-ibm flex items-center">
              <span className="w-1.5 h-3 bg-[#ff7a3d] mr-2 rounded-full" />
              Civic Problem Sites ({filteredCivicIssues.length})
            </h3>
          </div>

          {/* Search & Category Filter */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search site, landmark, ID..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-[#ff7a3d]"
              />
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {['ALL', 'Road Damage', 'Drainage', 'Water', 'Waste'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap cursor-pointer transition-all ${
                    selectedCategory === cat
                      ? 'bg-[#ff7a3d]/20 text-[#ff7a3d] border border-[#ff7a3d]/40 font-bold'
                      : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* List of Sites with "Visit Site" action */}
          <div className="space-y-2.5 max-h-[580px] overflow-y-auto pr-1">
            {filteredCivicIssues.map((issue) => {
              const isSelected = activeSiteIssue?.id === issue.id;
              return (
                <div
                  key={issue.id}
                  onClick={() => setActiveSiteIssue(issue)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer space-y-2.5 ${
                    isSelected
                      ? 'bg-[#ff7a3d]/10 border-[#ff7a3d]/60 ring-1 ring-[#ff7a3d]/30 shadow-md'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-white block">{issue.title}</span>
                      <span className="text-[10px] font-ibm text-slate-400 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#ff7a3d]" />
                        {issue.zone}
                      </span>
                    </div>
                    <span
                      className={`text-[9px] font-ibm px-1.5 py-0.5 rounded font-bold shrink-0 ${
                        issue.severity === 'CRITICAL'
                          ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                          : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                      }`}
                    >
                      {issue.severity}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                    {issue.description}
                  </p>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-800/80 text-[10px] font-ibm">
                    <span className="text-slate-500">Status: <strong className="text-white">{issue.status}</strong></span>
                    <button
                      type="button"
                      className={`px-2.5 py-1 rounded font-bold flex items-center space-x-1 ${
                        isSelected
                          ? 'bg-[#ff7a3d] text-[#0a1628]'
                          : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      <span>Visit Site</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: DEDICATED SITE VISIT & INSPECTION INTERFACE (Viewed ONLY this site) */}
        <div className="lg:col-span-8 space-y-4">
          {activeSiteIssue ? (
            <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-6 backdrop-blur-md space-y-5">
              {/* Site Header Banner */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-3">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-4 bg-[#ff7a3d] rounded-full" />
                    <span className="text-xs font-ibm uppercase tracking-wider text-[#ff7a3d] font-bold">
                      Site Visit Mode • Active Inspection Site
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-white font-space">
                    {activeSiteIssue.title}
                  </h2>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 font-ibm">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#ff7a3d]" />
                      {activeSiteIssue.zone}
                    </span>
                    <span className="flex items-center gap-1">
                      <Compass className="w-3.5 h-3.5 text-cyan-400" />
                      GPS: {activeSiteIssue.latitude.toFixed(4)}°N, {activeSiteIssue.longitude.toFixed(4)}°E
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-950 text-slate-300 border border-slate-800">
                      ID: {activeSiteIssue.id}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-ibm font-bold ${
                      activeSiteIssue.status === 'Resolved'
                        ? 'bg-[#3ecf8e]/20 text-[#3ecf8e] border border-[#3ecf8e]/30'
                        : activeSiteIssue.status === 'In Progress'
                        ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                        : 'bg-red-500/20 text-red-400 border border-red-500/30'
                    }`}
                  >
                    {activeSiteIssue.status}
                  </span>
                </div>
              </div>

              {/* Site 3D Map Zoom (Centered ONLY on this specific site!) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-ibm text-slate-400">
                  <span>Site Coordinate Pinpoint & Geospatial Scan:</span>
                  <span className="text-[#ff7a3d]">Target Site Locked</span>
                </div>
                <div className="h-[280px] rounded-xl overflow-hidden border border-slate-800 relative shadow-inner">
                  <DigitalTwinMap
                    issues={[activeSiteIssue]}
                    sensors={civicSensors}
                    selectedCategory={activeSiteIssue.category}
                  />
                </div>
              </div>

              {/* Site Metrics Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[10px] text-slate-500 font-ibm block uppercase">
                    Estimated Affected Citizens
                  </span>
                  <span className="text-base font-bold text-white font-ibm">
                    {activeSiteIssue.affected_citizens.toLocaleString()} residents
                  </span>
                </div>

                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[10px] text-slate-500 font-ibm block uppercase">
                    Civil Repair Budget Estimate
                  </span>
                  <span className="text-base font-bold text-[#ff7a3d] font-ibm">
                    ₹{activeSiteIssue.estimated_cost_inr.toLocaleString()} INR
                  </span>
                </div>

                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[10px] text-slate-500 font-ibm block uppercase">
                    AI Recommended Action
                  </span>
                  <span className="text-xs font-bold text-cyan-400 block line-clamp-1">
                    {activeSiteIssue.recommended_action}
                  </span>
                </div>
              </div>

              {/* Site Inspection Checklist & Audit Notes */}
              <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-800 space-y-3">
                <h4 className="text-xs font-bold text-white uppercase font-ibm flex items-center">
                  <ClipboardCheck className="w-4 h-4 text-[#ff7a3d] mr-2" />
                  Site Inspection Checklist & Field Audit
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-300 font-ibm">
                  <label className="flex items-center space-x-2 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800 cursor-pointer">
                    <input type="checkbox" defaultChecked className="accent-[#ff7a3d]" />
                    <span>Visual Depth & Asphalt Damage Verified</span>
                  </label>
                  <label className="flex items-center space-x-2 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800 cursor-pointer">
                    <input type="checkbox" defaultChecked className="accent-[#ff7a3d]" />
                    <span>Underground Utility Line Clearance Checked</span>
                  </label>
                  <label className="flex items-center space-x-2 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800 cursor-pointer">
                    <input type="checkbox" className="accent-[#ff7a3d]" />
                    <span>Traffic Diversion Barricades Deployed</span>
                  </label>
                  <label className="flex items-center space-x-2 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800 cursor-pointer">
                    <input type="checkbox" className="accent-[#ff7a3d]" />
                    <span>Compactor & Bitumen Unit Dispatched to Site</span>
                  </label>
                </div>

                {/* Site Inspection Action Buttons */}
                <div className="pt-2 flex flex-wrap gap-2.5">
                  <button
                    onClick={() => handleCompleteSiteInspection('In Progress')}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#ff7a3d] hover:bg-[#ff884d] text-[#0a1628] font-bold text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center space-x-2"
                  >
                    <Truck className="w-4 h-4" />
                    <span>Dispatch Civil Repair Crew to Site</span>
                  </button>

                  <button
                    onClick={() => handleCompleteSiteInspection('Resolved')}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#3ecf8e] hover:bg-[#4edb9b] text-[#0a1628] font-bold text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center space-x-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Mark Site Inspected & Resolved</span>
                  </button>
                </div>

                {inspectionCompleted && (
                  <div className="p-2.5 bg-[#3ecf8e]/10 border border-[#3ecf8e]/30 rounded-lg text-xs text-[#3ecf8e] font-ibm flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Site status successfully updated in Central Digital Twin repository!</span>
                  </div>
                )}
              </div>

              {/* Citizen Reports logged for this site */}
              {siteSpecificReports.length > 0 && (
                <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-2.5">
                  <h4 className="text-xs font-bold text-slate-200 uppercase font-ibm flex items-center justify-between">
                    <span>Citizen Complaints Logged for this Site ({siteSpecificReports.length})</span>
                    <span className="text-[10px] text-cyan-400">Fused in Cluster</span>
                  </h4>

                  <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                    {siteSpecificReports.map((rep) => (
                      <div
                        key={rep.id}
                        className="p-2.5 bg-slate-900/60 border border-slate-800 rounded-lg text-xs space-y-1"
                      >
                        <div className="flex justify-between font-semibold text-slate-200">
                          <span>{rep.problem_statement || rep.title || rep.issue_type}</span>
                          <span className="text-[10px] text-slate-400 font-ibm">{rep.user_name}</span>
                        </div>
                        <p className="text-[11px] text-slate-400">{rep.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-12 text-center text-slate-500 text-xs">
              Select a civic site from the left to enter Site Visit & Inspection Mode.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
