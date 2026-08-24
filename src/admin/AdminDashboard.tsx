import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  FirestoreCitizenReport,
  subscribeToCitizenReports,
  updateCitizenReportStatusInFirestore,
  deleteCitizenReportFromFirestore,
  seedInitialFirestoreReports,
} from '../lib/firestoreReports';
import { AdminAuth } from './AdminAuth';
import { AdminHeader } from './AdminHeader';
import { AdminStatsCards } from './AdminStatsCards';
import { AdminMapView } from './AdminMapView';
import { AdminReportsTable } from './AdminReportsTable';
import { AdminReportDetailModal } from './AdminReportDetailModal';
import { AdminUserManagement } from './AdminUserManagement';
import {
  ShieldCheck,
  RefreshCw,
  Sparkles,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Database,
} from 'lucide-react';

interface AdminDashboardProps {
  onExitToPublicView?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onExitToPublicView }) => {
  // Admin Authentication State
  const [adminUser, setAdminUser] = useState<{
    uid: string;
    email: string;
    displayName: string;
    role: string;
    department: string;
  } | null>(() => {
    try {
      const saved = sessionStorage.getItem('civictwin_admin_auth');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Real-time Firestore Reports
  const [reports, setReports] = useState<FirestoreCitizenReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Active Sub-Section: 'overview' | 'reports' | 'map' | 'admins'
  const [activeSection, setActiveSection] = useState<'overview' | 'reports' | 'map' | 'admins'>('overview');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');

  // Selected Report for Inspection Modal
  const [selectedReport, setSelectedReport] = useState<FirestoreCitizenReport | null>(null);
  const [updatingReportId, setUpdatingReportId] = useState<string | null>(null);

  // Notification Toast
  const [toastMessage, setToastMessage] = useState<{ text: string; isError?: boolean } | null>(null);

  const showToast = (text: string, isError: boolean = false) => {
    setToastMessage({ text, isError });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Subscribe to real-time Firestore collection 'citizen_reports'
  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribeToCitizenReports(
      (newReports) => {
        setReports(newReports);
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error('Firestore Error:', err);
        setError('Could not connect to Firestore database. Please verify network permissions.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Filtered reports calculation
  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      // 1. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesTitle = (report.title || '').toLowerCase().includes(q);
        const matchesDesc = (report.description || '').toLowerCase().includes(q);
        const matchesLoc = (report.location || '').toLowerCase().includes(q);
        const matchesReporter = (report.reporter_name || '').toLowerCase().includes(q);
        const matchesWard = (report.reporter_ward || '').toLowerCase().includes(q);
        const matchesId = (report.id || '').toLowerCase().includes(q);

        if (!matchesTitle && !matchesDesc && !matchesLoc && !matchesReporter && !matchesWard && !matchesId) {
          return false;
        }
      }

      // 2. Category Filter
      if (categoryFilter !== 'ALL' && report.category !== categoryFilter) {
        return false;
      }

      // 3. Status Filter
      if (statusFilter !== 'ALL' && report.status !== statusFilter) {
        return false;
      }

      // 4. Priority / Severity Filter
      if (priorityFilter !== 'ALL') {
        if (report.severity !== priorityFilter && report.priority !== priorityFilter) {
          return false;
        }
      }

      return true;
    });
  }, [reports, searchQuery, categoryFilter, statusFilter, priorityFilter]);

  // Handle status update in Firestore
  const handleStatusChange = async (
    reportId: string,
    newStatus: 'Pending' | 'In Progress' | 'Resolved',
    adminNotes?: string
  ) => {
    setUpdatingReportId(reportId);
    try {
      await updateCitizenReportStatusInFirestore(
        reportId,
        newStatus,
        adminNotes,
        adminUser ? { name: adminUser.displayName, email: adminUser.email } : undefined
      );

      // Update locally if selected in modal
      if (selectedReport && selectedReport.id === reportId) {
        setSelectedReport((prev) =>
          prev
            ? {
                ...prev,
                status: newStatus,
                admin_notes: adminNotes !== undefined ? adminNotes : prev.admin_notes,
                resolved_at: newStatus === 'Resolved' ? new Date().toISOString() : '',
              }
            : null
        );
      }

      showToast(`Status updated to "${newStatus}" in Firestore!`);
    } catch (err: any) {
      console.error('Failed to change status:', err);
      showToast('Failed to update status in Firestore: ' + err.message, true);
    } finally {
      setUpdatingReportId(null);
    }
  };

  // Handle delete report from Firestore
  const handleDeleteReport = async (reportId: string) => {
    try {
      await deleteCitizenReportFromFirestore(reportId);
      if (selectedReport?.id === reportId) {
        setSelectedReport(null);
      }
      showToast('Report removed from Firestore successfully.');
    } catch (err: any) {
      showToast('Failed to delete report: ' + err.message, true);
    }
  };

  // Seed / Reset realistic sample reports in Firestore
  const handleSeedReports = async () => {
    try {
      await seedInitialFirestoreReports();
      showToast('Realistic Chennai citizen reports seeded to Firestore!');
    } catch (err: any) {
      showToast('Failed to seed reports: ' + err.message, true);
    }
  };

  const handleManualRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      showToast('Firestore stream synchronized.');
    }, 600);
  };

  const handleAdminAuthenticated = (user: {
    uid: string;
    email: string;
    displayName: string;
    role: string;
    department: string;
  }) => {
    setAdminUser(user);
    try {
      sessionStorage.setItem('civictwin_admin_auth', JSON.stringify(user));
    } catch (e) {
      console.error(e);
    }
  };

  const handleAdminExit = () => {
    setAdminUser(null);
    try {
      sessionStorage.removeItem('civictwin_admin_auth');
    } catch (e) {
      console.error(e);
    }
    if (onExitToPublicView) {
      onExitToPublicView();
    }
  };

  // If not authenticated via Firebase Auth, render AdminAuth screen
  if (!adminUser) {
    return (
      <AdminAuth
        onAdminAuthenticated={handleAdminAuthenticated}
        onExitAdminMode={onExitToPublicView}
      />
    );
  }

  const pendingCount = reports.filter((r) => r.status === 'Pending').length;

  return (
    <div className="min-h-screen bg-[#05090f] text-[#f2f5fa] font-sans flex flex-col selection:bg-amber-500 selection:text-slate-950">
      {/* Ambient background glow */}
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_top_right,rgba(255,176,32,0.06),transparent_50%),radial-gradient(ellipse_at_bottom_left,rgba(56,189,248,0.06),transparent_50%)]" />

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 rounded-xl px-4 py-3 flex items-center space-x-2 text-xs font-mono border shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-bottom-2 duration-200 ${
            toastMessage.isError
              ? 'bg-rose-950/95 border-rose-500/40 text-rose-200'
              : 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
          }`}
        >
          {toastMessage.isError ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Admin Top Header Navigation */}
      <AdminHeader
        adminUser={adminUser}
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onExitAdmin={handleAdminExit}
        onRefreshData={handleManualRefresh}
        isRefreshing={isRefreshing}
        totalReportsCount={reports.length}
        pendingReportsCount={pendingCount}
      />

      {/* Main Admin Canvas */}
      <main className="flex-1 max-w-[1720px] w-full mx-auto p-4 lg:p-6 space-y-5 relative z-10">
        {/* Loading Spinner */}
        {loading && (
          <div className="p-8 text-center space-y-3 bg-slate-900/50 rounded-2xl border border-slate-800 backdrop-blur-md">
            <RefreshCw className="w-6 h-6 animate-spin text-amber-400 mx-auto" />
            <div className="text-xs font-mono text-slate-400">Loading citizen reports from Firebase Firestore...</div>
          </div>
        )}

        {/* Error Notice */}
        {error && (
          <div className="p-4 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-300 text-xs font-mono flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={handleManualRefresh}
              className="px-3 py-1 bg-rose-900/80 hover:bg-rose-800 rounded-lg text-white font-bold cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        )}

        {/* 1. OVERVIEW & LIVE FEED VIEW */}
        {activeSection === 'overview' && (
          <div className="space-y-5">
            {/* Top Stat Cards (Total, Pending, In Progress, Resolved, Category Chips) */}
            <AdminStatsCards
              reports={reports}
              activeCategoryFilter={categoryFilter}
              onSelectCategoryFilter={(cat) => setCategoryFilter(cat)}
              activeStatusFilter={statusFilter}
              onSelectStatusFilter={(stat) => setStatusFilter(stat)}
            />

            {/* Split Screen: Interactive Incident Map + Live Reports Queue */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Map View (5 Columns on Desktop) */}
              <div className="lg:col-span-5 space-y-4">
                <AdminMapView
                  reports={filteredReports}
                  selectedReport={selectedReport}
                  onSelectReport={(report) => setSelectedReport(report)}
                  onStatusChange={handleStatusChange}
                />

                {/* Firestore Quick Actions */}
                <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-md flex items-center justify-between">
                  <div className="text-[11px] font-mono text-slate-400">
                    <span className="text-white font-semibold">Need more sample incidents?</span>
                    <p className="text-[10px] text-slate-500">Inject additional verified Chennai municipal grievances</p>
                  </div>

                  <button
                    type="button"
                    onClick={handleSeedReports}
                    className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-900 border border-slate-800 text-amber-400 text-xs font-mono font-semibold flex items-center space-x-1.5 transition-all cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Seed Demo Incidents</span>
                  </button>
                </div>
              </div>

              {/* Reports Table / Card Feed (7 Columns on Desktop) */}
              <div className="lg:col-span-7">
                <AdminReportsTable
                  reports={filteredReports}
                  selectedReport={selectedReport}
                  onSelectReport={(report) => setSelectedReport(report)}
                  onStatusChange={handleStatusChange}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  categoryFilter={categoryFilter}
                  onCategoryFilterChange={setCategoryFilter}
                  statusFilter={statusFilter}
                  onStatusFilterChange={setStatusFilter}
                  priorityFilter={priorityFilter}
                  onPriorityFilterChange={setPriorityFilter}
                  updatingReportId={updatingReportId}
                />
              </div>
            </div>
          </div>
        )}

        {/* 2. DEDICATED FULL REPORTS QUEUE VIEW */}
        {activeSection === 'reports' && (
          <div className="space-y-5">
            <AdminStatsCards
              reports={reports}
              activeCategoryFilter={categoryFilter}
              onSelectCategoryFilter={(cat) => setCategoryFilter(cat)}
              activeStatusFilter={statusFilter}
              onSelectStatusFilter={(stat) => setStatusFilter(stat)}
            />

            <AdminReportsTable
              reports={filteredReports}
              selectedReport={selectedReport}
              onSelectReport={(report) => setSelectedReport(report)}
              onStatusChange={handleStatusChange}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              categoryFilter={categoryFilter}
              onCategoryFilterChange={setCategoryFilter}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              priorityFilter={priorityFilter}
              onPriorityFilterChange={setPriorityFilter}
              updatingReportId={updatingReportId}
            />
          </div>
        )}

        {/* 3. DEDICATED EXPANDED MAP VIEW */}
        {activeSection === 'map' && (
          <div className="space-y-5">
            <AdminMapView
              reports={filteredReports}
              selectedReport={selectedReport}
              onSelectReport={(report) => setSelectedReport(report)}
              onStatusChange={handleStatusChange}
            />

            <AdminReportsTable
              reports={filteredReports}
              selectedReport={selectedReport}
              onSelectReport={(report) => setSelectedReport(report)}
              onStatusChange={handleStatusChange}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              categoryFilter={categoryFilter}
              onCategoryFilterChange={setCategoryFilter}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              priorityFilter={priorityFilter}
              onPriorityFilterChange={setPriorityFilter}
              updatingReportId={updatingReportId}
            />
          </div>
        )}

        {/* 4. ADMIN ACCESS & USER MANAGEMENT (RESTRICTED TO LOGGED-IN ADMINS) */}
        {activeSection === 'admins' && (
          <AdminUserManagement currentAdmin={adminUser} />
        )}
      </main>

      {/* Deep Inspection & Work Order Detail Modal */}
      {selectedReport && (
        <AdminReportDetailModal
          report={selectedReport}
          onClose={() => setSelectedReport(null)}
          onStatusChange={handleStatusChange}
          onDeleteReport={handleDeleteReport}
          adminUser={adminUser ? { name: adminUser.displayName, email: adminUser.email } : undefined}
        />
      )}
    </div>
  );
};
export default AdminDashboard;
