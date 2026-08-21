import React, { useState } from 'react';
import { CivicIssue, Sensor, Alert, CitizenReport, User } from '../types';
import { DigitalTwinMap } from './DigitalTwinMap';
import {
  Activity,
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  Cpu,
  Eye,
  Filter,
  Flame,
  Layers,
  Lightbulb,
  MapPin,
  Power,
  Radio,
  RefreshCw,
  Search,
  Send,
  Shield,
  Sparkles,
  Truck,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';

interface ElectricDepartmentViewProps {
  user: User;
  issues: CivicIssue[];
  sensors: Sensor[];
  alerts: Alert[];
  citizenReports: CitizenReport[];
  onUpdateIssueStatus: (id: string, newStatus: CivicIssue['status']) => Promise<void>;
  onNavigateToCitizenReports: () => void;
}

export const ElectricDepartmentView: React.FC<ElectricDepartmentViewProps> = ({
  user,
  issues,
  sensors,
  alerts,
  citizenReports,
  onUpdateIssueStatus,
  onNavigateToCitizenReports,
}) => {
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIssue, setSelectedIssue] = useState<CivicIssue | null>(null);
  const [activeTab, setActiveTab] = useState<'grid' | 'reports'>('grid');

  // Filter issues for Electrical Department
  const electricIssues = issues.filter(
    (i) =>
      i.category === 'Streetlight' ||
      i.category === 'Traffic' ||
      i.title.toLowerCase().includes('electric') ||
      i.title.toLowerCase().includes('power') ||
      i.title.toLowerCase().includes('transformer') ||
      i.title.toLowerCase().includes('cable') ||
      i.title.toLowerCase().includes('light')
  );

  const filteredElectricIssues = electricIssues.filter((i) => {
    const matchesSearch =
      i.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      i.zone.toLowerCase().includes(searchQuery.toLowerCase()) ||
      i.id.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const electricSensors = sensors.filter(
    (s) => s.type === 'smart_streetlight' || s.type === 'air_quality'
  );

  const electricCitizenReports = citizenReports.filter(
    (r) =>
      r.issue_type === 'Streetlight' ||
      r.issue_type === 'Traffic' ||
      (r.description && r.description.toLowerCase().includes('electric')) ||
      (r.description && r.description.toLowerCase().includes('wire')) ||
      (r.description && r.description.toLowerCase().includes('power')) ||
      (r.description && r.description.toLowerCase().includes('light'))
  );

  const criticalElectricCount = electricIssues.filter(
    (i) => i.severity === 'CRITICAL' && i.status !== 'Resolved'
  ).length;

  return (
    <div className="space-y-4 max-w-[1720px] mx-auto pb-12">
      {/* Department Header */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-5 bg-gradient-to-b from-yellow-400 to-amber-500 rounded-full inline-block" />
            <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight font-space">
              PWD Electrical Engineering Division
            </h1>
            <span className="px-2 py-0.5 rounded text-[10px] font-ibm font-bold bg-yellow-500/10 text-yellow-400 border border-yellow-500/30">
              Tamil Nadu Generation & Distribution Corp
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time power grid monitoring, smart streetlight automated mesh, high-voltage transformer diagnostics & emergency crew dispatch.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="bg-slate-950/80 px-3 py-1.5 rounded-lg border border-slate-800 text-xs font-ibm">
            <span className="text-slate-500">Engineer: </span>
            <span className="text-yellow-400 font-bold">{user.name}</span>
          </div>
          <button
            onClick={onNavigateToCitizenReports}
            className="px-3.5 py-1.5 rounded-lg bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 text-xs font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>All Citizen Reports ({citizenReports.length})</span>
          </button>
        </div>
      </div>

      {/* 4 Electrical KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 backdrop-blur-md">
          <span className="text-xs text-slate-500 uppercase font-medium">Power Grid Health</span>
          <div className="text-2xl font-bold text-white mt-1 flex items-center gap-2">
            <span>98.4%</span>
            <Zap className="w-4 h-4 text-yellow-400" />
          </div>
          <span className="text-[11px] text-green-400 font-ibm mt-1 block">Nominal 50.02 Hz</span>
        </div>

        <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 backdrop-blur-md border-l-4 border-l-yellow-500/80">
          <span className="text-xs text-slate-500 uppercase font-medium">Electric Work Orders</span>
          <div className="text-2xl font-bold text-white mt-1">
            {electricIssues.length}
            <span className="text-xs font-normal text-amber-400 ml-2 font-ibm">
              ({criticalElectricCount} Critical)
            </span>
          </div>
          <span className="text-[11px] text-slate-400 font-ibm mt-1 block">Active Faults in City</span>
        </div>

        <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 backdrop-blur-md">
          <span className="text-xs text-slate-500 uppercase font-medium">Smart Streetlight Mesh</span>
          <div className="text-2xl font-bold text-white mt-1 flex items-center gap-2">
            <span>24,800</span>
            <Lightbulb className="w-4 h-4 text-amber-400" />
          </div>
          <span className="text-[11px] text-slate-400 font-ibm mt-1 block">Connected IoT Nodes</span>
        </div>

        <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 backdrop-blur-md">
          <span className="text-xs text-slate-500 uppercase font-medium">Citizen Electric Reports</span>
          <div className="text-2xl font-bold text-white mt-1 flex items-center gap-2">
            <span>{electricCitizenReports.length}</span>
            <Users className="w-4 h-4 text-cyan-400" />
          </div>
          <span className="text-[11px] text-cyan-400 font-ibm mt-1 block">Triage & Cluster Sync</span>
        </div>
      </div>

      {/* Main Grid View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: 3D Map focused on Electrical Assets */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4 backdrop-blur-md space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="w-1.5 h-3.5 bg-yellow-400 rounded-full" />
                <h3 className="text-xs font-bold text-white uppercase font-ibm">
                  Chennai Electrical Grid & Lighting Digital Twin
                </h3>
              </div>
              <span className="text-[10px] font-ibm text-yellow-400 bg-yellow-500/10 px-2 py-0.5 rounded border border-yellow-500/20">
                Live SCADA Telemetry Active
              </span>
            </div>

            <div className="h-[420px] rounded-xl overflow-hidden border border-slate-800 relative">
              <DigitalTwinMap
                issues={electricIssues}
                sensors={electricSensors}
                selectedCategory="Streetlight"
                onSelectIssue={(issue) => setSelectedIssue(issue)}
              />
            </div>
          </div>

          {/* Citizen Electrical Reports Stream */}
          <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-5 backdrop-blur-md space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-xs font-bold text-white uppercase font-ibm flex items-center">
                <span className="w-1.5 h-3 bg-cyan-400 mr-2 rounded-full" />
                Citizen Electrical Complaints & Transformer Faults ({electricCitizenReports.length})
              </h3>
              <button
                onClick={onNavigateToCitizenReports}
                className="text-[11px] text-yellow-400 hover:underline font-semibold cursor-pointer"
              >
                Open Full Citizen Portal →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[220px] overflow-y-auto pr-1">
              {electricCitizenReports.map((rep) => (
                <div
                  key={rep.id}
                  className="p-3 bg-slate-950/80 border border-slate-800 rounded-lg space-y-1.5 text-xs hover:border-yellow-500/40 transition-colors"
                >
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-slate-200 truncate max-w-[180px]">
                      {rep.problem_statement || rep.title || rep.issue_type}
                    </span>
                    <span className="text-[9px] font-ibm px-1.5 py-0.5 rounded bg-yellow-500/10 text-yellow-400 border border-yellow-500/20">
                      {rep.priority}
                    </span>
                  </div>
                  <p className="text-slate-400 text-[11px] line-clamp-2">{rep.description}</p>
                  <div className="flex justify-between text-[10px] text-slate-500 font-ibm">
                    <span>{rep.location}</span>
                    <span>{rep.user_name}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Electrical Work Orders & Dispatch */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-5 backdrop-blur-md space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-xs font-bold text-white uppercase font-ibm flex items-center">
                <span className="w-1.5 h-3 bg-yellow-400 mr-2 rounded-full" />
                Electrical Work Orders
              </h3>
              <span className="text-[10px] font-ibm text-slate-400">
                {filteredElectricIssues.length} Active
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search electrical issue..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-yellow-500"
              />
            </div>

            <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
              {filteredElectricIssues.map((issue) => (
                <div
                  key={issue.id}
                  onClick={() => setSelectedIssue(issue)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer space-y-2 ${
                    selectedIssue?.id === issue.id
                      ? 'bg-yellow-500/10 border-yellow-500/50 ring-1 ring-yellow-500/30'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-bold text-white">{issue.title}</span>
                    <span
                      className={`text-[9px] font-ibm px-1.5 py-0.5 rounded font-bold ${
                        issue.severity === 'CRITICAL'
                          ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                          : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                      }`}
                    >
                      {issue.severity}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-400 line-clamp-2">{issue.description}</p>

                  <div className="flex items-center justify-between text-[10px] text-slate-500 font-ibm">
                    <span>{issue.zone}</span>
                    <span className="text-yellow-400 font-bold">{issue.status}</span>
                  </div>

                  {/* Quick Action Buttons for Electrical Department */}
                  <div className="pt-2 border-t border-slate-800/80 flex items-center gap-1.5">
                    {issue.status !== 'In Progress' && issue.status !== 'Resolved' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdateIssueStatus(issue.id, 'In Progress');
                        }}
                        className="flex-1 py-1 px-2 rounded bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-400 text-[10px] font-bold transition-colors cursor-pointer text-center"
                      >
                        ⚡ Dispatch Linemen
                      </button>
                    )}
                    {issue.status !== 'Resolved' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdateIssueStatus(issue.id, 'Resolved');
                        }}
                        className="flex-1 py-1 px-2 rounded bg-[#3ecf8e]/20 hover:bg-[#3ecf8e]/30 text-[#3ecf8e] text-[10px] font-bold transition-colors cursor-pointer text-center"
                      >
                        ✓ Mark Restored
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
