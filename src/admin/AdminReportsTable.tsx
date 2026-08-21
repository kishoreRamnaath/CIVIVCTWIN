import React, { useState } from 'react';
import { FirestoreCitizenReport } from '../lib/firestoreReports';
import {
  Search,
  Filter,
  Eye,
  Clock,
  MapPin,
  User,
  Phone,
  Mail,
  AlertTriangle,
  Flame,
  CheckCircle2,
  Activity,
  Layers,
  ChevronRight,
  ExternalLink,
  SlidersHorizontal,
  Calendar,
  Sparkles,
  RefreshCw,
  ImageIcon,
} from 'lucide-react';

interface AdminReportsTableProps {
  reports: FirestoreCitizenReport[];
  selectedReport: FirestoreCitizenReport | null;
  onSelectReport: (report: FirestoreCitizenReport) => void;
  onStatusChange: (reportId: string, newStatus: 'Pending' | 'In Progress' | 'Resolved') => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  categoryFilter: string;
  onCategoryFilterChange: (cat: string) => void;
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
  priorityFilter: string;
  onPriorityFilterChange: (priority: string) => void;
  updatingReportId: string | null;
}

const CATEGORY_TAGS: Record<string, { label: string; icon: string; badge: string }> = {
  'Road Damage': { label: 'Road Damage', icon: '🚧', badge: 'bg-orange-500/10 text-orange-400 border-orange-500/30' },
  Drainage: { label: 'Storm Drainage', icon: '🌊', badge: 'bg-blue-500/10 text-blue-400 border-blue-500/30' },
  Waste: { label: 'Solid Waste', icon: '🗑️', badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' },
  Streetlight: { label: 'Streetlighting', icon: '⚡', badge: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30' },
  Traffic: { label: 'Traffic / Gridlock', icon: '🚦', badge: 'bg-purple-500/10 text-purple-400 border-purple-500/30' },
  Water: { label: 'Water Supply', icon: '💧', badge: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30' },
  Other: { label: 'Civic Other', icon: '📍', badge: 'bg-slate-500/10 text-slate-400 border-slate-500/30' },
};

export const AdminReportsTable: React.FC<AdminReportsTableProps> = ({
  reports,
  selectedReport,
  onSelectReport,
  onStatusChange,
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryFilterChange,
  statusFilter,
  onStatusFilterChange,
  priorityFilter,
  onPriorityFilterChange,
  updatingReportId,
}) => {
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('cards');

  // Formatting date/time
  const formatReportDateTime = (isoDate: string) => {
    try {
      const d = new Date(isoDate);
      return {
        date: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
        time: d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      };
    } catch {
      return { date: 'Recent', time: '' };
    }
  };

  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden backdrop-blur-md shadow-xl flex flex-col space-y-4 p-4 sm:p-5">
      {/* Header & Filter Controls Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pb-2 border-b border-slate-800/80">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-1.5 h-4 bg-amber-400 rounded-full" />
            <h2 className="text-sm sm:text-base font-bold text-white font-space tracking-tight">
              Citizen Grievance Queue ({reports.length} Records)
            </h2>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Real-time reports synced with Firebase Firestore database
          </p>
        </div>

        {/* View Mode Toggle */}
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer ${
              viewMode === 'cards'
                ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            Grid Cards View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer ${
              viewMode === 'table'
                ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            Detailed Table View
          </button>
        </div>
      </div>

      {/* Filter Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {/* Search Field */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search problem, location, reporter..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>

        {/* Category Filter Dropdown */}
        <select
          value={categoryFilter}
          onChange={(e) => onCategoryFilterChange(e.target.value)}
          className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
        >
          <option value="ALL">All Categories (Road, Water, Drainage...)</option>
          <option value="Road Damage">🚧 Road Damage & Potholes</option>
          <option value="Drainage">🌊 Stormwater Drainage</option>
          <option value="Waste">🗑️ Solid Waste & Garbage</option>
          <option value="Streetlight">⚡ Streetlights & Electrical</option>
          <option value="Traffic">🚦 Traffic & Signals</option>
          <option value="Water">💧 Water Supply & Pipelines</option>
        </select>

        {/* Status Filter Dropdown */}
        <select
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value)}
          className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
        >
          <option value="ALL">All Statuses (Pending, In Progress, Resolved)</option>
          <option value="Pending">⏳ Pending Triage</option>
          <option value="In Progress">🔄 Active / In Progress</option>
          <option value="Resolved">✅ Resolved / Closed</option>
        </select>

        {/* Priority / Severity Filter Dropdown */}
        <select
          value={priorityFilter}
          onChange={(e) => onPriorityFilterChange(e.target.value)}
          className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
        >
          <option value="ALL">All Priorities & Severities</option>
          <option value="CRITICAL">🔴 Critical Severity (P1)</option>
          <option value="HIGH">🟠 High Severity (P2)</option>
          <option value="MEDIUM">🟡 Medium Severity (P3)</option>
          <option value="LOW">🟢 Low Severity (P4)</option>
        </select>
      </div>

      {/* Empty State */}
      {reports.length === 0 && (
        <div className="py-12 text-center space-y-3 bg-slate-950/50 rounded-xl border border-slate-800/80">
          <div className="w-12 h-12 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center mx-auto text-slate-500">
            <SlidersHorizontal className="w-6 h-6" />
          </div>
          <div className="text-sm font-semibold text-slate-300">No citizen reports match the current filter criteria</div>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try clearing search keywords or selecting "All" in the category/status dropdowns.
          </p>
        </div>
      )}

      {/* 1. GRID CARDS VIEW */}
      {viewMode === 'cards' && reports.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {reports.map((report) => {
            const cat = CATEGORY_TAGS[report.category] || CATEGORY_TAGS['Other'];
            const dt = formatReportDateTime(report.created_at);
            const isSelected = selectedReport?.id === report.id;
            const isUpdating = updatingReportId === report.id;

            return (
              <div
                key={report.id}
                onClick={() => onSelectReport(report)}
                className={`bg-slate-950/80 border rounded-2xl p-4 transition-all duration-200 cursor-pointer flex flex-col justify-between space-y-3 hover:border-slate-700 relative overflow-hidden group ${
                  isSelected
                    ? 'border-amber-500/80 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500/50'
                    : 'border-slate-800/90'
                }`}
              >
                {/* Top Card Bar: Category, Severity, Status */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border flex items-center gap-1 ${cat.badge}`}>
                      <span>{cat.icon}</span>
                      <span>{report.category}</span>
                    </span>

                    <div className="flex items-center gap-1.5">
                      {/* Priority Tag */}
                      <span
                        className={`text-[9.5px] font-mono font-bold px-2 py-0.5 rounded border ${
                          report.severity === 'CRITICAL'
                            ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                            : report.severity === 'HIGH'
                            ? 'bg-orange-500/15 text-orange-400 border-orange-500/30'
                            : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                        }`}
                      >
                        {report.severity} · {report.priority}
                      </span>
                    </div>
                  </div>

                  {/* Image Thumbnail (if uploaded) */}
                  {report.image_url && (
                    <div className="w-full h-32 rounded-xl overflow-hidden mb-3 border border-slate-800 relative group/img">
                      <img
                        src={report.image_url}
                        alt="Citizen Proof"
                        className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-slate-950/80 text-[10px] font-mono text-slate-300 border border-slate-800 backdrop-blur-md flex items-center gap-1">
                        <ImageIcon className="w-3 h-3 text-cyan-400" />
                        <span>Proof Photo</span>
                      </div>
                    </div>
                  )}

                  {/* Problem Statement Heading */}
                  <h3 className="text-xs sm:text-sm font-bold text-white leading-snug group-hover:text-amber-400 transition-colors line-clamp-2">
                    {report.title || report.problem_statement}
                  </h3>

                  {/* Location with Pin */}
                  <div className="flex items-start space-x-1.5 text-slate-400 text-[11px] mt-1.5">
                    <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <span className="line-clamp-1">{report.location}</span>
                  </div>

                  {/* Reporter Details Snippet */}
                  <div className="mt-2.5 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-300 font-sans">
                    <div className="flex items-center space-x-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-semibold text-white">{report.reporter_name}</span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {report.reporter_ward || 'Ward Central'}
                    </span>
                  </div>
                </div>

                {/* Bottom Bar: Date & Status Changer Dropdown */}
                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center space-x-1 text-[10px] font-mono text-slate-400">
                    <Calendar className="w-3 h-3 text-slate-500" />
                    <span>{dt.date} {dt.time}</span>
                  </div>

                  {/* Live Status Changer Dropdown */}
                  <div className="relative">
                    <select
                      value={report.status}
                      disabled={isUpdating}
                      onChange={(e) => {
                        e.stopPropagation();
                        onStatusChange(report.id, e.target.value as any);
                      }}
                      className={`text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg border focus:outline-none cursor-pointer ${
                        report.status === 'Resolved'
                          ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
                          : report.status === 'In Progress'
                          ? 'bg-blue-950/80 text-blue-300 border-blue-500/40'
                          : 'bg-amber-950/80 text-amber-300 border-amber-500/40'
                      }`}
                    >
                      <option value="Pending" className="bg-slate-950 text-amber-400">⏳ Pending</option>
                      <option value="In Progress" className="bg-slate-950 text-blue-400">🔄 In Progress</option>
                      <option value="Resolved" className="bg-slate-950 text-emerald-400">✅ Resolved</option>
                    </select>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. DETAILED TABLE VIEW */}
      {viewMode === 'table' && reports.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left text-xs font-sans">
            <thead className="bg-slate-950 text-slate-400 font-mono text-[10.5px] uppercase border-b border-slate-800">
              <tr>
                <th className="py-3 px-3.5">Category & Issue</th>
                <th className="py-3 px-3.5">Reporter Info</th>
                <th className="py-3 px-3.5">Location & Landmark</th>
                <th className="py-3 px-3.5">Severity / Priority</th>
                <th className="py-3 px-3.5">Date & Time</th>
                <th className="py-3 px-3.5 text-center">Status Action</th>
                <th className="py-3 px-3.5 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {reports.map((report) => {
                const cat = CATEGORY_TAGS[report.category] || CATEGORY_TAGS['Other'];
                const dt = formatReportDateTime(report.created_at);
                const isSelected = selectedReport?.id === report.id;
                const isUpdating = updatingReportId === report.id;

                return (
                  <tr
                    key={report.id}
                    onClick={() => onSelectReport(report)}
                    className={`hover:bg-slate-800/40 cursor-pointer transition-colors ${
                      isSelected ? 'bg-amber-500/5' : ''
                    }`}
                  >
                    {/* Category & Title */}
                    <td className="py-3 px-3.5 max-w-[280px]">
                      <div className="flex items-start space-x-2.5">
                        {report.image_url ? (
                          <img
                            src={report.image_url}
                            alt="Proof"
                            className="w-10 h-10 rounded-lg object-cover border border-slate-800 shrink-0"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-sm shrink-0">
                            {cat.icon}
                          </div>
                        )}
                        <div>
                          <span className={`text-[9.5px] font-mono px-1.5 py-0.2 rounded border font-semibold ${cat.badge}`}>
                            {report.category}
                          </span>
                          <div className="font-bold text-white text-xs mt-1 leading-snug line-clamp-1">
                            {report.title || report.problem_statement}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Reporter Info */}
                    <td className="py-3 px-3.5 font-mono text-[11px] text-slate-300">
                      <div className="font-semibold text-white">{report.reporter_name}</div>
                      <div className="text-[10px] text-slate-400">{report.reporter_phone || report.reporter_email}</div>
                      <div className="text-[9.5px] text-slate-500">{report.reporter_ward || 'Ward Central'}</div>
                    </td>

                    {/* Location */}
                    <td className="py-3 px-3.5 text-[11px] text-slate-300 max-w-[200px]">
                      <div className="flex items-center space-x-1">
                        <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span className="line-clamp-1">{report.location}</span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                        GPS: {Number(report.latitude).toFixed(4)}, {Number(report.longitude).toFixed(4)}
                      </div>
                    </td>

                    {/* Severity / Priority */}
                    <td className="py-3 px-3.5 font-mono text-[11px]">
                      <span
                        className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                          report.severity === 'CRITICAL'
                            ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                            : report.severity === 'HIGH'
                            ? 'bg-orange-500/15 text-orange-400 border-orange-500/30'
                            : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                        }`}
                      >
                        {report.severity} ({report.priority})
                      </span>
                    </td>

                    {/* Date / Time */}
                    <td className="py-3 px-3.5 font-mono text-[11px] text-slate-400">
                      <div>{dt.date}</div>
                      <div className="text-[10px] text-slate-500">{dt.time}</div>
                    </td>

                    {/* Status Changer */}
                    <td className="py-3 px-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={report.status}
                        disabled={isUpdating}
                        onChange={(e) => {
                          e.stopPropagation();
                          onStatusChange(report.id, e.target.value as any);
                        }}
                        className={`text-[11px] font-mono font-bold px-2 py-1 rounded-lg border focus:outline-none cursor-pointer ${
                          report.status === 'Resolved'
                            ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
                            : report.status === 'In Progress'
                            ? 'bg-blue-950/80 text-blue-300 border-blue-500/40'
                            : 'bg-amber-950/80 text-amber-300 border-amber-500/40'
                        }`}
                      >
                        <option value="Pending" className="bg-slate-950 text-amber-400">Pending</option>
                        <option value="In Progress" className="bg-slate-950 text-blue-400">In Progress</option>
                        <option value="Resolved" className="bg-slate-950 text-emerald-400">Resolved</option>
                      </select>
                    </td>

                    {/* Action */}
                    <td className="py-3 px-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectReport(report)}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 text-[11px] font-mono inline-flex items-center space-x-1 cursor-pointer"
                      >
                        <Eye className="w-3 h-3 text-amber-400" />
                        <span>Inspect</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
