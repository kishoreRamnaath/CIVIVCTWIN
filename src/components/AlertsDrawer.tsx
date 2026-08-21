import React from 'react';
import { Alert } from '../types';
import { api } from '../lib/api';
import {
  AlertOctagon,
  AlertTriangle,
  Bell,
  CheckCircle,
  Clock,
  ExternalLink,
  Info,
  MapPin,
  X,
} from 'lucide-react';

interface AlertsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  alerts: Alert[];
  onRefreshAlerts: () => void;
  onSelectIssueId?: (issueId: string) => void;
}

export const AlertsDrawer: React.FC<AlertsDrawerProps> = ({
  isOpen,
  onClose,
  alerts,
  onRefreshAlerts,
  onSelectIssueId,
}) => {
  if (!isOpen) return null;

  const handleAcknowledge = async (id: string) => {
    try {
      await api.acknowledgeAlert(id);
      onRefreshAlerts();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-[#0b1424] border-l border-slate-800 shadow-2xl flex flex-col justify-between">
          {/* Header */}
          <div className="p-5 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/30">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white tracking-wide">
                  REAL-TIME ALERT CENTER
                </h2>
                <p className="text-xs text-slate-400">
                  {alerts.length} Active System Telemetry Warnings
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Alert List */}
          <div className="p-5 overflow-y-auto space-y-3 flex-1">
            {alerts.length === 0 ? (
              <div className="text-center py-16 text-slate-500 space-y-2">
                <CheckCircle className="w-8 h-8 mx-auto text-emerald-400" />
                <p className="text-sm">No active alerts! City telemetry is nominal.</p>
              </div>
            ) : (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`p-4 rounded-xl border transition-all text-xs space-y-2.5 ${
                    alert.type === 'CRITICAL'
                      ? 'bg-rose-950/20 border-rose-500/40 text-slate-200'
                      : alert.type === 'WARNING'
                      ? 'bg-amber-950/20 border-amber-500/40 text-slate-200'
                      : 'bg-slate-900 border-slate-800 text-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-extrabold uppercase ${
                      alert.type === 'CRITICAL' ? 'bg-rose-500/30 text-rose-300 border border-rose-500/50' : 'bg-amber-500/30 text-amber-300 border border-amber-500/50'
                    }`}>
                      {alert.type} • {alert.domain}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(alert.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-white leading-relaxed">
                    {alert.message}
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                    {alert.related_issue_id ? (
                      <button
                        onClick={() => {
                          if (onSelectIssueId && alert.related_issue_id) {
                            onSelectIssueId(alert.related_issue_id);
                            onClose();
                          }
                        }}
                        className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1 text-[11px] font-medium cursor-pointer"
                      >
                        <ExternalLink className="w-3 h-3" /> Inspect on GIS Map
                      </button>
                    ) : (
                      <span className="text-slate-500 text-[10px] font-mono">ID: {alert.id}</span>
                    )}

                    <button
                      onClick={() => handleAcknowledge(alert.id)}
                      className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium border border-slate-700 transition-colors cursor-pointer"
                    >
                      Acknowledge
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-slate-800 text-center text-[11px] text-slate-500 font-mono">
            Autonomous Urban Telemetry Monitoring Service
          </div>
        </div>
      </div>
    </div>
  );
};
