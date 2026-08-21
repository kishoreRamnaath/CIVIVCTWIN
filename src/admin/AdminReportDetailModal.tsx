import React, { useState } from 'react';
import { FirestoreCitizenReport } from '../lib/firestoreReports';
import {
  X,
  MapPin,
  User,
  Phone,
  Mail,
  Calendar,
  Clock,
  CheckCircle2,
  Activity,
  AlertTriangle,
  Flame,
  FileText,
  Shield,
  Building2,
  Send,
  Sparkles,
  ExternalLink,
  Layers,
  Save,
  Trash2,
  ZoomIn,
} from 'lucide-react';

interface AdminReportDetailModalProps {
  report: FirestoreCitizenReport | null;
  onClose: () => void;
  onStatusChange: (reportId: string, newStatus: 'Pending' | 'In Progress' | 'Resolved', adminNotes?: string) => Promise<void>;
  onDeleteReport?: (reportId: string) => Promise<void>;
  adminUser?: { name: string; email: string };
}

const CATEGORY_TAGS: Record<string, { label: string; icon: string; badge: string }> = {
  'Road Damage': { label: 'Road Damage & Potholes', icon: '🚧', badge: 'bg-orange-500/15 text-orange-400 border-orange-500/30' },
  Drainage: { label: 'Stormwater Drainage', icon: '🌊', badge: 'bg-blue-500/15 text-blue-400 border-blue-500/30' },
  Waste: { label: 'Solid Waste & Garbage', icon: '🗑️', badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  Streetlight: { label: 'Streetlights & Electrical Grid', icon: '⚡', badge: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30' },
  Traffic: { label: 'Traffic & Junction Flow', icon: '🚦', badge: 'bg-purple-500/15 text-purple-400 border-purple-500/30' },
  Water: { label: 'Water Supply Distribution', icon: '💧', badge: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30' },
  Other: { label: 'Civic Infrastructure', icon: '📍', badge: 'bg-slate-500/15 text-slate-400 border-slate-500/30' },
};

export const AdminReportDetailModal: React.FC<AdminReportDetailModalProps> = ({
  report,
  onClose,
  onStatusChange,
  onDeleteReport,
  adminUser,
}) => {
  if (!report) return null;

  const [currentStatus, setCurrentStatus] = useState<'Pending' | 'In Progress' | 'Resolved'>(report.status);
  const [adminNotes, setAdminNotes] = useState(report.admin_notes || '');
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [enlargedImage, setEnlargedImage] = useState(false);

  const cat = CATEGORY_TAGS[report.category] || CATEGORY_TAGS['Other'];

  const handleSaveStatusAndNotes = async () => {
    setSaving(true);
    setSaveSuccess(false);
    try {
      await onStatusChange(report.id, currentStatus, adminNotes);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to update status & notes:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!onDeleteReport) return;
    if (!confirm('Are you sure you want to permanently delete this citizen report from Firestore?')) return;
    try {
      await onDeleteReport(report.id);
      onClose();
    } catch (err) {
      console.error(err);
    }
  };

  // Format Date & Time
  const createdDate = new Date(report.created_at);
  const formattedDate = createdDate.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const formattedTime = createdDate.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden my-6 flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <span className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border flex items-center gap-1.5 ${cat.badge}`}>
              <span>{cat.icon}</span>
              <span>{report.category}</span>
            </span>

            <span className="font-mono text-xs text-slate-400">
              ID: <strong className="text-white">{report.id}</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-slate-300 text-xs">
          {/* Main Title & Problem Statement */}
          <div className="space-y-2">
            <h2 className="text-lg sm:text-xl font-bold text-white font-space leading-tight">
              {report.title || report.problem_statement}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
              {report.description}
            </p>
          </div>

          {/* 2-Column Details Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Left Column: Reporter Details & Image */}
            <div className="space-y-4">
              {/* Reporter Contact Profile Card */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                  <span className="font-mono font-semibold text-slate-200 uppercase tracking-wider flex items-center space-x-1.5">
                    <User className="w-3.5 h-3.5 text-amber-400" />
                    <span>Citizen Reporter Profile</span>
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    VERIFIED CITIZEN
                  </span>
                </div>

                <div className="space-y-2 font-mono text-[11.5px]">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Name:</span>
                    <span className="font-bold text-white">{report.reporter_name}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Citizen ID:</span>
                    <span className="text-amber-400">{report.reporter_id || 'CIT-2026-REG'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Email:</span>
                    <span className="text-slate-300">{report.reporter_email}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Mobile Phone:</span>
                    <span className="text-slate-300">{report.reporter_phone || 'Unlisted'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Municipal Ward:</span>
                    <span className="text-slate-200">{report.reporter_ward || 'Ward 141 - Central'}</span>
                  </div>
                </div>
              </div>

              {/* Uploaded Proof Photo */}
              {report.image_url ? (
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-slate-200 uppercase tracking-wider flex items-center space-x-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Uploaded Incident Proof</span>
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">Click to expand</span>
                  </div>

                  <div
                    onClick={() => setEnlargedImage(!enlargedImage)}
                    className="relative rounded-xl overflow-hidden border border-slate-800 cursor-pointer group"
                  >
                    <img
                      src={report.image_url}
                      alt="Incident Proof"
                      className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-slate-950/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-mono text-xs gap-1.5">
                      <ZoomIn className="w-4 h-4 text-cyan-400" />
                      <span>Click to view full image</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 text-center text-slate-500 font-mono text-xs">
                  No photographic proof uploaded by citizen
                </div>
              )}
            </div>

            {/* Right Column: Location, AI Triage & Severity, Status Action */}
            <div className="space-y-4">
              {/* Location & GPS Info */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-2.5">
                <div className="font-mono font-semibold text-slate-200 uppercase tracking-wider flex items-center space-x-1.5 border-b border-slate-800/80 pb-2">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  <span>Geographic Location</span>
                </div>

                <div className="space-y-1.5 font-sans">
                  <div className="font-semibold text-white text-xs">{report.location}</div>
                  <div className="font-mono text-[11px] text-slate-400">
                    Coordinates: <strong>{Number(report.latitude).toFixed(5)}° N, {Number(report.longitude).toFixed(5)}° E</strong>
                  </div>
                  <div className="font-mono text-[10.5px] text-slate-500 flex items-center space-x-2 pt-1">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    <span>Reported: {formattedDate} at {formattedTime}</span>
                  </div>
                </div>
              </div>

              {/* Severity & AI Triage Scoring */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-2.5">
                <div className="font-mono font-semibold text-slate-200 uppercase tracking-wider flex items-center justify-between border-b border-slate-800/80 pb-2">
                  <span className="flex items-center space-x-1.5">
                    <Shield className="w-3.5 h-3.5 text-cyan-400" />
                    <span>AI Triage & Priority Scoring</span>
                  </span>
                  <span className="text-[10px] font-mono text-cyan-400">
                    {report.ai_confidence || 92}% Confidence
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                  <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-slate-500 text-[10px]">Severity Level:</div>
                    <div className="font-bold text-amber-400 text-xs mt-0.5">{report.severity}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-slate-500 text-[10px]">Assigned Priority:</div>
                    <div className="font-bold text-white text-xs mt-0.5">{report.priority}</div>
                  </div>
                </div>

                {report.ai_triage_notes && (
                  <p className="text-[11px] text-slate-400 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/80 italic">
                    "{report.ai_triage_notes}"
                  </p>
                )}

                {report.assigned_department && (
                  <div className="text-[11px] font-mono text-slate-300 flex items-center space-x-1.5 pt-1">
                    <Building2 className="w-3.5 h-3.5 text-amber-400" />
                    <span>Assigned: <strong>{report.assigned_department}</strong></span>
                  </div>
                )}
              </div>

              {/* Status Manager & Admin Notes (Direct Firestore update) */}
              <div className="bg-slate-950/90 border border-amber-500/30 rounded-xl p-4 space-y-3 shadow-lg shadow-amber-500/5">
                <div className="font-mono font-semibold text-amber-400 uppercase tracking-wider flex items-center justify-between border-b border-slate-800/80 pb-2">
                  <span className="flex items-center space-x-1.5">
                    <Layers className="w-3.5 h-3.5 text-amber-400" />
                    <span>Work Order Status Manager</span>
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">Live Firestore Sync</span>
                </div>

                {/* 3 Status Selection Buttons */}
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setCurrentStatus('Pending')}
                    className={`py-2 px-2 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer ${
                      currentStatus === 'Pending'
                        ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md font-bold'
                        : 'bg-slate-900 border-slate-800 text-amber-400 hover:bg-amber-500/10'
                    }`}
                  >
                    ⏳ Pending
                  </button>

                  <button
                    type="button"
                    onClick={() => setCurrentStatus('In Progress')}
                    className={`py-2 px-2 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer ${
                      currentStatus === 'In Progress'
                        ? 'bg-blue-500 text-slate-950 border-blue-400 shadow-md font-bold'
                        : 'bg-slate-900 border-slate-800 text-blue-400 hover:bg-blue-500/10'
                    }`}
                  >
                    🔄 In Progress
                  </button>

                  <button
                    type="button"
                    onClick={() => setCurrentStatus('Resolved')}
                    className={`py-2 px-2 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer ${
                      currentStatus === 'Resolved'
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md font-bold'
                        : 'bg-slate-900 border-slate-800 text-emerald-400 hover:bg-emerald-500/10'
                    }`}
                  >
                    ✅ Resolved
                  </button>
                </div>

                {/* Admin Notes / Dispatch Comments */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono text-slate-400 flex items-center justify-between">
                    <span>Administrator Dispatch / Resolution Notes:</span>
                    <span className="text-[10px] text-slate-500">Visible in municipal log</span>
                  </label>
                  <textarea
                    rows={3}
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Enter dispatch order #, contractor details, or resolution proof..."
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Save Feedback Banner */}
                {saveSuccess && (
                  <div className="p-2.5 rounded-lg bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-[11px] font-mono flex items-center space-x-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>✓ Successfully updated report status & notes in Firestore!</span>
                  </div>
                )}

                {/* Save Button */}
                <button
                  type="button"
                  onClick={handleSaveStatusAndNotes}
                  disabled={saving}
                  className="w-full py-2.5 px-4 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-bold text-xs font-mono rounded-xl shadow-lg transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving to Firestore...' : 'Update Status in Firestore'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
          {onDeleteReport && (
            <button
              type="button"
              onClick={handleDelete}
              className="text-xs font-mono text-rose-400 hover:text-rose-300 flex items-center space-x-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete from Firestore</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-mono font-semibold transition-colors cursor-pointer ml-auto"
          >
            Close Window
          </button>
        </div>
      </div>
    </div>
  );
};
