import React, { useState, useEffect } from 'react';
import { User, Alert } from '../types';
import {
  Activity,
  AlertTriangle,
  ArrowRightLeft,
  BarChart3,
  ChevronDown,
  Cpu,
  Layers,
  LogOut,
  MapPin,
  Radio,
  Send,
  Shield,
  Sliders,
  Sparkles,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';

interface NavbarProps {
  user: User | null;
  activeTab: 'command-center' | 'simulator' | 'citizen-portal' | 'analytics' | 'admin';
  setActiveTab: (tab: 'command-center' | 'simulator' | 'citizen-portal' | 'analytics' | 'admin') => void;
  activeAlerts: Alert[];
  onOpenAlerts: () => void;
  onOpenArchitecture: () => void;
  onOpenPortal: () => void;
  onLogout: () => void;
  liveTelemetryActive: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  activeTab,
  setActiveTab,
  activeAlerts,
  onOpenAlerts,
  onOpenArchitecture,
  onOpenPortal,
  onLogout,
  liveTelemetryActive,
}) => {
  const [time, setTime] = useState('');
  const [date, setDate] = useState('');
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setDate(now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const criticalAlertsCount = activeAlerts.filter(a => a.type === 'CRITICAL' && a.status === 'ACTIVE').length;

  const getRoleBadgeInfo = () => {
    if (!user) return { tag: 'GUEST', color: 'bg-slate-700 text-slate-300', label: 'Guest' };
    if (user.subRole === 'higher_authority') return { tag: 'HA', color: 'bg-[#ffb020] text-[#0a1628]', label: 'Higher Authority' };
    if (user.subRole === 'pwd_civic') return { tag: 'CE', color: 'bg-[#ff7a3d] text-[#0a1628]', label: 'PWD Chief Eng.' };
    if (user.subRole === 'pwd_electric') return { tag: 'EE', color: 'bg-[#3aa0ff] text-[#0a1628]', label: 'PWD Electric Eng.' };
    if (user.subRole === 'peoples' || user.role === 'Citizen') return { tag: 'PP', color: 'bg-[#3ecf8e] text-[#0a1628]', label: 'Citizen / Peoples' };
    return { tag: 'ADM', color: 'bg-cyan-500 text-slate-950', label: user.role };
  };

  const roleInfo = getRoleBadgeInfo();

  return (
    <header className="sticky top-0 z-40 bg-[#020617]/95 backdrop-blur-md border-b border-slate-800/80 px-4 lg:px-6 py-2.5 transition-all">
      <div className="max-w-[1720px] mx-auto flex flex-col lg:flex-row items-center justify-between gap-3">
        {/* Left: Brand, Status, Subtitle */}
        <div className="flex items-center space-x-4 w-full lg:w-auto justify-between lg:justify-start">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('command-center')}>
            <div className="w-8 h-8 bg-gradient-to-br from-[#ff7a3d] to-[#ffb088] rounded-lg flex items-center justify-center font-bold text-[#0a1628] shadow-sm font-space">
              CT
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl font-bold tracking-tight text-white leading-none font-space">
                  Civic<span className="bg-gradient-to-r from-[#ff7a3d] to-[#ffb088] bg-clip-text text-transparent">Twin</span>
                </h1>
                <span className="hidden sm:inline px-1.5 py-0.5 rounded text-[9px] font-ibm font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                  SIH 25031
                </span>
              </div>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider font-ibm mt-0.5">
                AI Digital Twin Platform
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center space-x-3 pl-3 border-l border-slate-800">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 bg-[#3ecf8e] rounded-full animate-pulse shadow-[0_0_8px_rgba(62,207,142,0.6)]" />
              <span className="text-xs font-ibm text-[#3ecf8e] uppercase tracking-tight">
                All Systems Operational
              </span>
            </div>
            <div className="h-3.5 w-px bg-slate-800" />
            <div className="text-xs text-slate-400 uppercase tracking-widest font-ibm hidden md:inline">
              Chennai | Tamil Nadu (Zones 1–15)
            </div>
          </div>
        </div>

        {/* Center: Main Navigation Tabs */}
        <nav className="flex items-center space-x-1.5 bg-slate-900/50 p-1.5 rounded-xl border border-slate-800 overflow-x-auto max-w-full">
          {/* Command Center: Visible to Authorities and Engineers */}
          {user?.subRole !== 'peoples' && user?.role !== 'Citizen' && (
            <button
              id="nav-tab-command-center"
              onClick={() => setActiveTab('command-center')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center space-x-2 whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'command-center'
                  ? 'bg-[#ff7a3d]/20 text-[#ff7a3d] border border-[#ff7a3d]/40 font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>
                {user?.subRole === 'pwd_electric'
                  ? 'Electric Command'
                  : user?.subRole === 'pwd_civic'
                  ? 'Civic Command & Site Visit'
                  : 'Command Center'}
              </span>
            </button>
          )}

          {/* Simulator: Visible to Higher Authority & Electric */}
          {(user?.subRole === 'higher_authority' || user?.subRole === 'pwd_electric') && (
            <button
              id="nav-tab-simulator"
              onClick={() => setActiveTab('simulator')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center space-x-2 whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'simulator'
                  ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>City Simulator</span>
            </button>
          )}

          {/* Citizen Reports: Accessible to ALL roles */}
          <button
            id="nav-tab-citizen-portal"
            onClick={() => setActiveTab('citizen-portal')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center space-x-2 whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'citizen-portal'
                ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-semibold shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            {user?.subRole !== 'peoples' && user?.role !== 'Citizen' && (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>
              {user?.subRole === 'peoples' || user?.role === 'Citizen'
                ? 'Citizen Report & History'
                : 'Citizen Reports'}
            </span>
          </button>

          {/* Analytics: Visible to Authorities and Engineers */}
          {user?.subRole !== 'peoples' && user?.role !== 'Citizen' && (
            <button
              id="nav-tab-analytics"
              onClick={() => setActiveTab('analytics')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center space-x-2 whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'analytics'
                  ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Analytics</span>
            </button>
          )}

          {/* Admin Dashboard: Protected by Firebase Auth */}
          <button
            id="nav-tab-admin"
            onClick={() => setActiveTab('admin')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center space-x-2 whitespace-nowrap transition-all cursor-pointer shadow-sm ${
              activeTab === 'admin'
                ? 'bg-gradient-to-r from-amber-500/25 to-orange-500/25 text-amber-200 border border-amber-400 font-bold shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:border-amber-400/60'
            }`}
          >
            <Shield className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span className="font-semibold tracking-wide">Admin Dashboard</span>
            <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono">
              AUTH
            </span>
          </button>
        </nav>

        {/* Right: Telemetry, Pipeline, Alerts, Role Portal Switcher */}
        <div className="flex items-center space-x-2.5 w-full lg:w-auto justify-end">
          {/* Architecture Pipeline Modal Button (Hidden for Citizen / People Portal) */}
          {user?.subRole !== 'peoples' && user?.role !== 'Citizen' && (
            <button
              id="btn-open-pipeline"
              onClick={onOpenArchitecture}
              className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900/60 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 transition-colors cursor-pointer"
              title="View CivicTwin Architecture Pipeline"
            >
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Pipeline</span>
            </button>
          )}

          {/* Real-time Alerts Bell */}
          <button
            id="btn-alerts-drawer"
            onClick={onOpenAlerts}
            className="relative p-2 rounded-lg bg-slate-900/60 hover:bg-slate-800 border border-slate-800 text-slate-300 transition-colors cursor-pointer"
            title="Live Alert Center"
          >
            <AlertTriangle className={`w-4 h-4 ${criticalAlertsCount > 0 ? 'text-red-400 animate-bounce' : 'text-slate-400'}`} />
            {activeAlerts.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white text-[9px] font-bold flex items-center justify-center border border-[#020617]">
                {activeAlerts.length}
              </span>
            )}
          </button>

          {/* Time & Date Display */}
          <div className="text-right hidden xl:block pl-2 border-l border-slate-800 font-ibm">
            <div className="text-[10px] text-slate-500 leading-tight">{date}</div>
            <div className="text-xs font-bold text-white leading-tight">{time}</div>
          </div>

          {/* Portal / Role Switcher Button */}
          <button
            id="btn-open-portal"
            onClick={onOpenPortal}
            className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-gradient-to-r from-slate-900 to-slate-950 hover:border-cyan-500/40 border border-slate-800 transition-all cursor-pointer shadow-sm group"
            title="Switch Access Portal / Role Login"
          >
            <div className={`w-5 h-5 rounded flex items-center justify-center font-bold text-[10px] ${roleInfo.color}`}>
              {roleInfo.tag}
            </div>
            <div className="text-left hidden sm:block">
              <div className="text-[11px] font-bold text-slate-200 group-hover:text-cyan-300 leading-none">
                {user ? user.name.split(' ')[0] : 'Portal'}
              </div>
              <div className="text-[9px] text-slate-400 font-mono leading-none mt-0.5">
                {roleInfo.label}
              </div>
            </div>
            <ArrowRightLeft className="w-3 h-3 text-slate-400 group-hover:text-cyan-400" />
          </button>
        </div>
      </div>
    </header>
  );
};
