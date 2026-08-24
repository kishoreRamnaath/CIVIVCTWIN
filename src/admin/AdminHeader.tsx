import React from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';
import {
  ShieldCheck,
  RefreshCw,
  LogOut,
  ArrowLeft,
  LayoutDashboard,
  FileText,
  MapPin,
  Users,
} from 'lucide-react';

interface AdminHeaderProps {
  adminUser: {
    uid: string;
    email: string;
    displayName: string;
    role: string;
    department: string;
  };
  activeSection: 'overview' | 'reports' | 'map' | 'admins';
  onSelectSection: (section: 'overview' | 'reports' | 'map' | 'admins') => void;
  onExitAdmin: () => void;
  onRefreshData: () => void;
  isRefreshing: boolean;
  totalReportsCount: number;
  pendingReportsCount: number;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  adminUser,
  activeSection,
  onSelectSection,
  onExitAdmin,
  onRefreshData,
  isRefreshing,
  totalReportsCount,
  pendingReportsCount,
}) => {
  const handleSignOut = async () => {
    try {
      await signOut(auth);
      onExitAdmin();
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  return (
    <header className="bg-slate-950/90 border-b border-slate-800 backdrop-blur-xl sticky top-0 z-40 px-4 lg:px-6 py-3.5 shadow-xl">
      <div className="max-w-[1720px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        {/* Left Brand & Admin Badge */}
        <div className="flex items-center space-x-3.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center text-slate-950 font-bold shadow-lg shadow-amber-500/20 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>

          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-base font-bold text-white tracking-tight font-space">
                CivicTwin <span className="text-amber-400">Admin Command Suite</span>
              </h1>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30 font-bold">
                MUNICIPAL ADMIN
              </span>
            </div>
            <div className="flex items-center space-x-2 text-[11px] font-mono text-slate-400 mt-0.5">
              <span>{adminUser.displayName}</span>
              <span>·</span>
              <span className="text-slate-500">{adminUser.department}</span>
            </div>
          </div>
        </div>

        {/* Center: Admin Sub-View Switcher Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-900/80 rounded-xl border border-slate-800 text-xs font-mono self-start md:self-auto">
          <button
            type="button"
            onClick={() => onSelectSection('overview')}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center space-x-1.5 transition-all cursor-pointer ${
              activeSection === 'overview'
                ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Overview & Live Feed</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectSection('reports')}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center space-x-1.5 transition-all cursor-pointer ${
              activeSection === 'reports'
                ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Reports Queue ({totalReportsCount})</span>
            {pendingReportsCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full bg-amber-950 text-amber-300 border border-amber-500/40 text-[9.5px]">
                {pendingReportsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectSection('map')}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center space-x-1.5 transition-all cursor-pointer ${
              activeSection === 'map'
                ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Incident Map</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectSection('admins')}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center space-x-1.5 transition-all cursor-pointer ${
              activeSection === 'admins'
                ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Admin Access Control</span>
          </button>
        </div>

        {/* Right Action Tools */}
        <div className="flex items-center space-x-2.5 self-end md:self-auto">
          {/* Firestore Live Indicator */}
          <div className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-mono text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Firestore Live Sync</span>
          </div>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={onRefreshData}
            disabled={isRefreshing}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
            title="Refresh Firestore Stream"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-amber-400' : ''}`} />
          </button>

          {/* Return to Citizen Public View */}
          <button
            type="button"
            onClick={onExitAdmin}
            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white text-xs font-mono font-semibold flex items-center space-x-1.5 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Public View</span>
          </button>

          {/* Sign Out Button */}
          <button
            type="button"
            onClick={handleSignOut}
            className="px-3 py-1.5 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 border border-rose-500/30 text-rose-300 text-xs font-mono font-semibold flex items-center space-x-1.5 transition-all cursor-pointer"
            title="Sign Out of Firebase Administrator Account"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
};
