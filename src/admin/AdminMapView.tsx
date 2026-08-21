import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { FirestoreCitizenReport } from '../lib/firestoreReports';
import {
  MapPin,
  Maximize2,
  Minimize2,
  Navigation,
  Layers,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Activity,
  Eye,
} from 'lucide-react';

interface AdminMapViewProps {
  reports: FirestoreCitizenReport[];
  selectedReport: FirestoreCitizenReport | null;
  onSelectReport: (report: FirestoreCitizenReport) => void;
  onStatusChange: (reportId: string, newStatus: 'Pending' | 'In Progress' | 'Resolved') => void;
}

const CATEGORY_COLORS: Record<string, { hex: string; bg: string; icon: string }> = {
  'Road Damage': { hex: '#f97316', bg: 'rgba(249,115,22,0.2)', icon: '🚧' },
  Drainage: { hex: '#3b82f6', bg: 'rgba(59,130,246,0.2)', icon: '🌊' },
  Waste: { hex: '#10b981', bg: 'rgba(16,185,129,0.2)', icon: '🗑️' },
  Streetlight: { hex: '#eab308', bg: 'rgba(234,179,8,0.2)', icon: '⚡' },
  Traffic: { hex: '#a855f7', bg: 'rgba(168,85,247,0.2)', icon: '🚦' },
  Water: { hex: '#06b6d4', bg: 'rgba(6,182,212,0.2)', icon: '💧' },
  Other: { hex: '#94a3b8', bg: 'rgba(148,163,184,0.2)', icon: '📍' },
};

export const AdminMapView: React.FC<AdminMapViewProps> = ({
  reports,
  selectedReport,
  onSelectReport,
  onStatusChange,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [13.0418, 80.2341], // Chennai Center (T. Nagar)
        zoom: 12,
        zoomControl: true,
      });

      // Dark theme carto tiles
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
        maxZoom: 19,
      }).addTo(map);

      markersLayerRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update Markers when reports change or map expands
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer) return;

    markersLayer.clearLayers();
    const bounds: L.LatLngExpression[] = [];

    reports.forEach((report) => {
      const lat = Number(report.latitude) || 13.0418;
      const lng = Number(report.longitude) || 80.2341;
      bounds.push([lat, lng]);

      const catInfo = CATEGORY_COLORS[report.category] || CATEGORY_COLORS['Other'];
      const isCritical = report.severity === 'CRITICAL';
      const isSelected = selectedReport?.id === report.id;

      // Status indicator color
      const statusColor =
        report.status === 'Resolved'
          ? '#10b981'
          : report.status === 'In Progress'
          ? '#3b82f6'
          : '#f59e0b';

      const customIcon = L.divIcon({
        className: 'custom-admin-marker',
        html: `
          <div style="
            position: relative;
            display: flex;
            align-items: center;
            justify-content: center;
            width: ${isSelected ? '38px' : '32px'};
            height: ${isSelected ? '38px' : '32px'};
            background: #0f172a;
            border: 2px solid ${isSelected ? '#38bdf8' : catInfo.hex};
            border-radius: 50%;
            box-shadow: 0 0 ${isCritical ? '16px rgba(239,68,68,0.8)' : '8px rgba(0,0,0,0.5)'};
            transform: translate(-50%, -50%);
            transition: all 0.2s ease;
            cursor: pointer;
          ">
            <span style="font-size: ${isSelected ? '16px' : '14px'}; line-height: 1;">${catInfo.icon}</span>
            <span style="
              position: absolute;
              bottom: -2px;
              right: -2px;
              width: 10px;
              height: 10px;
              border-radius: 50%;
              background: ${statusColor};
              border: 1.5px solid #0f172a;
            "></span>
            ${
              isCritical
                ? `<span style="
                    position: absolute;
                    inset: -4px;
                    border-radius: 50%;
                    border: 2px solid #ef4444;
                    animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;
                    opacity: 0.75;
                  "></span>`
                : ''
            }
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker([lat, lng], { icon: customIcon });

      // Popup content
      const popupHtml = `
        <div style="font-family: sans-serif; color: #0f172a; padding: 4px; min-width: 220px; max-width: 280px;">
          ${
            report.image_url
              ? `<img src="${report.image_url}" alt="Report" style="width: 100%; height: 110px; object-fit: cover; border-radius: 8px; margin-bottom: 8px;" />`
              : ''
          }
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px;">
            <span style="font-size: 10px; font-weight: bold; padding: 2px 6px; border-radius: 4px; background: ${catInfo.bg}; color: ${catInfo.hex};">
              ${catInfo.icon} ${report.category}
            </span>
            <span style="font-size: 10px; font-weight: bold; padding: 2px 6px; border-radius: 4px; background: ${
              report.status === 'Resolved' ? '#dcfce7; color: #15803d;' : report.status === 'In Progress' ? '#dbeafe; color: #1d4ed8;' : '#fef3c7; color: #b45309;'
            }">
              ${report.status}
            </span>
          </div>
          <div style="font-weight: bold; font-size: 12px; line-height: 1.3; margin-bottom: 4px; color: #0f172a;">
            ${report.title || report.problem_statement}
          </div>
          <div style="font-size: 11px; color: #64748b; margin-bottom: 6px;">
            📍 ${report.location}
          </div>
          <div style="font-size: 10px; color: #475569; margin-bottom: 8px; border-top: 1px solid #e2e8f0; padding-top: 4px;">
            👤 <strong>${report.reporter_name}</strong> (${report.reporter_ward || 'Ward'})
          </div>
          <div style="display: flex; gap: 4px;">
            <button id="btn-popup-inspect-${report.id}" style="
              flex: 1;
              background: #0284c7;
              color: white;
              border: none;
              padding: 5px 8px;
              border-radius: 6px;
              font-size: 11px;
              font-weight: 600;
              cursor: pointer;
            ">
              View Details
            </button>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);

      marker.on('popupopen', () => {
        const inspectBtn = document.getElementById(`btn-popup-inspect-${report.id}`);
        if (inspectBtn) {
          inspectBtn.onclick = () => {
            onSelectReport(report);
          };
        }
      });

      marker.on('click', () => {
        onSelectReport(report);
      });

      markersLayer.addLayer(marker);
    });

    // Auto fit bounds if points exist
    if (bounds.length > 0 && !selectedReport) {
      map.fitBounds(bounds as any, { padding: [40, 40], maxZoom: 14 });
    }
  }, [reports, selectedReport, onSelectReport, onStatusChange]);

  // Center on selected report if clicked from table
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedReport) return;

    const lat = Number(selectedReport.latitude) || 13.0418;
    const lng = Number(selectedReport.longitude) || 80.2341;
    map.flyTo([lat, lng], 15, { animate: true, duration: 1 });
  }, [selectedReport]);

  const handleRecenterChennai = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([13.0418, 80.2341], 12, { animate: true });
    }
  };

  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden backdrop-blur-md relative shadow-xl flex flex-col">
      {/* Map Control Bar */}
      <div className="p-3.5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between flex-wrap gap-2 z-10">
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
          <h3 className="text-xs font-bold text-white font-mono uppercase tracking-wider flex items-center space-x-1.5">
            <MapPin className="w-3.5 h-3.5 text-cyan-400" />
            <span>Interactive Municipal Incident Map ({reports.length} Pinpoints)</span>
          </h3>
        </div>

        <div className="flex items-center space-x-2 text-xs">
          <button
            type="button"
            onClick={handleRecenterChennai}
            className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white font-mono text-[11px] flex items-center space-x-1 cursor-pointer"
          >
            <Navigation className="w-3 h-3 text-cyan-400" />
            <span>Center Chennai</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white font-mono text-[11px] flex items-center space-x-1 cursor-pointer"
          >
            {isExpanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
            <span>{isExpanded ? 'Collapse' : 'Expand'}</span>
          </button>
        </div>
      </div>

      {/* Leaflet Canvas */}
      <div
        ref={mapContainerRef}
        style={{ height: isExpanded ? '550px' : '360px' }}
        className="w-full transition-all duration-300 relative z-0"
      />

      {/* Map Legend Overlay */}
      <div className="p-2.5 bg-slate-950/90 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
        <div className="flex items-center space-x-3">
          <span className="text-slate-500 font-semibold uppercase">Status Legend:</span>
          <span className="flex items-center space-x-1 text-amber-400">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span>Pending</span>
          </span>
          <span className="flex items-center space-x-1 text-blue-400">
            <span className="w-2 h-2 rounded-full bg-blue-400" />
            <span>In Progress</span>
          </span>
          <span className="flex items-center space-x-1 text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>Resolved</span>
          </span>
        </div>

        <div className="text-[10px] text-slate-500">
          Click any pinpoint to view reporter & issue details
        </div>
      </div>
    </div>
  );
};
