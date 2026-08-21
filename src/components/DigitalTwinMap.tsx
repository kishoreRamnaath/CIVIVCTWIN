import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { CivicIssue, Sensor } from '../types';
import { AiAssistantModal } from './AiAssistantModal';
import { StateProblemMatrixModal } from './StateProblemMatrixModal';
import {
  AlertTriangle,
  Building,
  CheckCircle2,
  Clock,
  Coins,
  Compass,
  Cpu,
  Layers,
  MapPin,
  Radio,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Users,
  Wrench,
  X,
  Zap,
} from 'lucide-react';

interface DigitalTwinMapProps {
  issues: CivicIssue[];
  sensors: Sensor[];
  onUpdateIssueStatus: (id: string, newStatus: CivicIssue['status']) => Promise<void>;
  selectedIssueId?: string | null;
  onSelectIssue?: (issue: CivicIssue | null) => void;
}

export const DigitalTwinMap: React.FC<DigitalTwinMapProps> = ({
  issues,
  sensors,
  onUpdateIssueStatus,
  selectedIssueId,
  onSelectIssue,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [activeLayerFilter, setActiveLayerFilter] = useState<'all' | 'issues' | 'sensors'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeModalItem, setActiveModalItem] = useState<{ type: 'issue'; data: CivicIssue } | { type: 'sensor'; data: Sensor } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Search & AI Assistant State
  const [searchQuery, setSearchQuery] = useState('');
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [isStateMatrixOpen, setIsStateMatrixOpen] = useState(false);
  const [aiAssistantDefaultPrompt, setAiAssistantDefaultPrompt] = useState<string>('');
  const [searchNotFoundMessage, setSearchNotFoundMessage] = useState<string | null>(null);

  // Initialize Leaflet Map centered in Chennai, Tamil Nadu
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [13.0827, 80.2707], // Chennai, Tamil Nadu
        zoom: 12,
        zoomControl: false,
        attributionControl: false,
      });

      // Zoom control in bottom right
      L.control.zoom({ position: 'bottomright' }).addTo(map);

      // Dark CartoDB Voyager Tile Layer
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager_labels_under/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
        subdomains: 'abcd',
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

  // Filter issues based on category and search query
  const filteredIssues = issues.filter(issue => {
    if (selectedCategory !== 'all' && issue.category !== selectedCategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        issue.title.toLowerCase().includes(q) ||
        issue.description.toLowerCase().includes(q) ||
        issue.zone.toLowerCase().includes(q) ||
        issue.category.toLowerCase().includes(q) ||
        issue.id.toLowerCase().includes(q);
      return match;
    }
    return true;
  });

  const filteredSensors = sensors.filter(sensor => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        sensor.name.toLowerCase().includes(q) ||
        sensor.location.toLowerCase().includes(q) ||
        sensor.zone.toLowerCase().includes(q) ||
        sensor.sensor_type.toLowerCase().includes(q) ||
        sensor.id.toLowerCase().includes(q);
      return match;
    }
    return true;
  });

  // Update Markers when data, filters, or search change
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) return;

    markersLayerRef.current.clearLayers();

    // 1. Plot Issues
    if (activeLayerFilter === 'all' || activeLayerFilter === 'issues') {
      filteredIssues.forEach(issue => {
        let markerColor = '#f43f5e'; // CRITICAL rose/red
        let ringClass = 'marker-pulse-critical';
        let badgeBg = 'bg-rose-500';

        if (issue.severity === 'HIGH') {
          markerColor = '#f97316';
          ringClass = '';
          badgeBg = 'bg-amber-500';
        } else if (issue.severity === 'MEDIUM') {
          markerColor = '#eab308';
          ringClass = '';
          badgeBg = 'bg-yellow-500';
        } else if (issue.status === 'Resolved') {
          markerColor = '#10b981';
          ringClass = '';
          badgeBg = 'bg-emerald-500';
        }

        const isHighlight = selectedIssueId === issue.id;

        const iconHtml = `
          <div class="relative flex items-center justify-center cursor-pointer group">
            ${(issue.severity === 'CRITICAL' && issue.status !== 'Resolved') || isHighlight ? `<div class="absolute w-8 h-8 rounded-full ${badgeBg}/50 ${ringClass} animate-ping"></div>` : ''}
            <div class="w-7 h-7 rounded-full flex items-center justify-center text-white shadow-xl border-2 ${isHighlight ? 'border-cyan-300 scale-125' : 'border-slate-900'} font-bold text-[10px] transition-transform" style="background-color: ${markerColor}">
              ${issue.priority}
            </div>
          </div>
        `;

        const customIcon = L.divIcon({
          html: iconHtml,
          className: 'custom-map-marker',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });

        const marker = L.marker([issue.latitude, issue.longitude], { icon: customIcon });

        marker.on('click', () => {
          setActiveModalItem({ type: 'issue', data: issue });
          if (onSelectIssue) onSelectIssue(issue);
        });

        marker.bindTooltip(`
          <div class="p-1.5 font-sans text-xs">
            <div class="font-bold text-slate-100">${issue.title}</div>
            <div class="text-[10px] text-slate-400 mt-0.5">${issue.zone}</div>
            <div class="text-[10px] text-slate-300 mt-0.5">AI Risk: <span class="text-rose-400 font-semibold">${issue.ai_score}/100</span> | Status: <span class="text-cyan-300">${issue.status}</span></div>
          </div>
        `, { direction: 'top', offset: [0, -12], className: 'custom-leaflet-tooltip' });

        markersLayerRef.current?.addLayer(marker);
      });
    }

    // 2. Plot Sensors
    if (activeLayerFilter === 'all' || activeLayerFilter === 'sensors') {
      filteredSensors.forEach(sensor => {
        let sensorColor = '#22d3ee'; // cyan
        let pulseClass = 'marker-pulse-sensor';

        if (sensor.status === 'CRITICAL' || sensor.status === 'ANOMALY') {
          sensorColor = '#f43f5e';
        } else if (sensor.status === 'WARNING') {
          sensorColor = '#f59e0b';
        }

        const iconHtml = `
          <div class="relative flex items-center justify-center cursor-pointer group">
            ${sensor.status !== 'NORMAL' ? `<div class="absolute w-7 h-7 rounded-full bg-cyan-500/30 ${pulseClass}"></div>` : ''}
            <div class="w-5 h-5 rounded-md flex items-center justify-center text-slate-950 font-extrabold text-[9px] shadow-md border border-slate-900" style="background-color: ${sensorColor}">
              S
            </div>
          </div>
        `;

        const customIcon = L.divIcon({
          html: iconHtml,
          className: 'custom-sensor-marker',
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        });

        const marker = L.marker([sensor.latitude, sensor.longitude], { icon: customIcon });

        marker.on('click', () => {
          setActiveModalItem({ type: 'sensor', data: sensor });
        });

        marker.bindTooltip(`
          <div class="p-1 font-sans text-xs">
            <div class="font-bold text-cyan-300">IoT Node: ${sensor.name}</div>
            <div class="text-[10px] text-slate-300">Telemetry: ${sensor.value} ${sensor.unit} (${sensor.status})</div>
          </div>
        `, { direction: 'top', offset: [0, -8] });

        markersLayerRef.current?.addLayer(marker);
      });
    }
  }, [issues, sensors, filteredIssues, filteredSensors, activeLayerFilter, selectedCategory, selectedIssueId, onSelectIssue]);

  // Handle selected issue prop from external selection
  useEffect(() => {
    if (selectedIssueId) {
      const match = issues.find(i => i.id === selectedIssueId);
      if (match) {
        setActiveModalItem({ type: 'issue', data: match });
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([match.latitude, match.longitude], 15, { duration: 1.2 });
        }
      }
    }
  }, [selectedIssueId, issues]);

  // Search Submit Handler (Button Click & Enter)
  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSearchNotFoundMessage(null);

    const q = searchQuery.trim().toLowerCase();
    if (!q) return;

    // Check if query matches a known Chennai issue
    const issueMatch = issues.find(i =>
      i.title.toLowerCase().includes(q) ||
      i.zone.toLowerCase().includes(q) ||
      i.category.toLowerCase().includes(q) ||
      i.description.toLowerCase().includes(q)
    );

    if (issueMatch) {
      setActiveModalItem({ type: 'issue', data: issueMatch });
      if (onSelectIssue) onSelectIssue(issueMatch);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.flyTo([issueMatch.latitude, issueMatch.longitude], 15, { duration: 1.2 });
      }
      return;
    }

    // Check if query matches an IoT Sensor
    const sensorMatch = sensors.find(s =>
      s.name.toLowerCase().includes(q) ||
      s.zone.toLowerCase().includes(q) ||
      s.location.toLowerCase().includes(q)
    );

    if (sensorMatch) {
      setActiveModalItem({ type: 'sensor', data: sensorMatch });
      if (mapInstanceRef.current) {
        mapInstanceRef.current.flyTo([sensorMatch.latitude, sensorMatch.longitude], 15, { duration: 1.2 });
      }
      return;
    }

    // If not found directly, offer to ask AI Assistant about the problem or open state matrix
    setSearchNotFoundMessage(`No exact pin for "${searchQuery}". Click below to let Chennai AI Assistant investigate or view State Matrix.`);
  };

  // Quick Area / Problem Preset Handler
  const handleQuickPreset = (name: string, lat: number, lng: number, zoom: number, issueTitleQuery?: string) => {
    setSearchNotFoundMessage(null);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([lat, lng], zoom, { duration: 1.2 });
    }

    if (issueTitleQuery) {
      setSearchQuery(issueTitleQuery);
      const match = issues.find(i => i.title.toLowerCase().includes(issueTitleQuery.toLowerCase()) || i.zone.toLowerCase().includes(issueTitleQuery.toLowerCase()));
      if (match) {
        setActiveModalItem({ type: 'issue', data: match });
        if (onSelectIssue) onSelectIssue(match);
      }
    } else {
      setSearchQuery('');
    }
  };

  const handleStatusChange = async (issueId: string, newStatus: CivicIssue['status']) => {
    setActionLoading(true);
    try {
      await onUpdateIssueStatus(issueId, newStatus);
      if (activeModalItem && activeModalItem.type === 'issue') {
        setActiveModalItem({
          type: 'issue',
          data: { ...activeModalItem.data, status: newStatus },
        });
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleFlyFromAi = (lat: number, lng: number, zoom = 15, issueId?: string) => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([lat, lng], zoom, { duration: 1.2 });
    }
    if (issueId) {
      const match = issues.find(i => i.id === issueId);
      if (match) {
        setActiveModalItem({ type: 'issue', data: match });
        if (onSelectIssue) onSelectIssue(match);
      }
    }
  };

  return (
    <div className="relative w-full h-[580px] lg:h-[680px] rounded-2xl overflow-hidden border border-slate-800 bg-[#070e1d] shadow-2xl flex flex-col font-sans">
      
      {/* Top Search & Controls Bar */}
      <div className="absolute top-3 left-3 right-3 z-[1000] flex flex-col gap-2 pointer-events-none">
        
        {/* Row 1: State & Problem Search Bar with "Search Problem" Button + AI & Matrix Triggers */}
        <div className="flex flex-wrap items-center justify-between gap-2 pointer-events-auto">
          
          {/* Main Search Input & Explicit Search Button */}
          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center gap-1.5 bg-[#0b1424]/95 backdrop-blur-md p-1.5 rounded-xl border border-cyan-800/80 shadow-2xl flex-1 max-w-xl"
          >
            <div className="relative flex-1 flex items-center">
              <MapPin className="absolute left-3 w-4 h-4 text-cyan-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search state, Chennai problem, Velachery, T. Nagar, OMR, Flooding..."
                className="w-full bg-slate-900/80 border border-slate-700/80 focus:border-cyan-400 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-100 placeholder-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 text-slate-400 hover:text-white p-0.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Explicit "Search Problem" Button */}
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-md transition-all cursor-pointer shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search Problem</span>
            </button>
          </form>

          {/* AI Urban Assistant & State Matrix Trigger Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setAiAssistantDefaultPrompt(searchQuery ? `Analyze problem: ${searchQuery}` : '');
                setIsAiModalOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600/90 to-purple-600/90 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold text-xs border border-indigo-400/40 shadow-lg flex items-center gap-1.5 transition-all cursor-pointer backdrop-blur-md"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-300 animate-pulse" />
              <span>AI Urban Assistant</span>
            </button>

            <button
              onClick={() => setIsStateMatrixOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-[#0b1424]/90 hover:bg-slate-800 text-slate-200 font-semibold text-xs border border-slate-700 shadow-lg flex items-center gap-1.5 transition-all cursor-pointer backdrop-blur-md"
            >
              <Building className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">State Matrix</span>
            </button>
          </div>
        </div>

        {/* Row 2: Quick Chennai Hotspot & State Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pointer-events-auto scrollbar-none">
          <span className="text-[10px] font-mono font-bold text-slate-400 bg-slate-950/80 px-2 py-1 rounded-md border border-slate-800 shrink-0">
            QUICK PIN:
          </span>
          <button
            onClick={() => handleQuickPreset('Chennai All', 13.0827, 80.2707, 12)}
            className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-900/90 hover:bg-cyan-950 text-slate-300 hover:text-cyan-300 border border-slate-700/80 shrink-0 cursor-pointer transition-colors"
          >
            🏙️ All Chennai (GCC)
          </button>
          <button
            onClick={() => handleQuickPreset('Velachery', 12.9815, 80.2180, 15, 'Velachery')}
            className="text-[11px] px-2.5 py-1 rounded-lg bg-rose-950/70 hover:bg-rose-900/80 text-rose-300 border border-rose-800/80 shrink-0 cursor-pointer transition-colors"
          >
            🌊 Velachery (Flood Risk)
          </button>
          <button
            onClick={() => handleQuickPreset('T. Nagar', 13.0418, 80.2337, 16, 'Usman')}
            className="text-[11px] px-2.5 py-1 rounded-lg bg-amber-950/70 hover:bg-amber-900/80 text-amber-300 border border-amber-800/80 shrink-0 cursor-pointer transition-colors"
          >
            🚧 T. Nagar (Road Crater)
          </button>
          <button
            onClick={() => handleQuickPreset('OMR IT Corridor', 12.9010, 80.2279, 14, 'OMR')}
            className="text-[11px] px-2.5 py-1 rounded-lg bg-indigo-950/70 hover:bg-indigo-900/80 text-indigo-300 border border-indigo-800/80 shrink-0 cursor-pointer transition-colors"
          >
            🚦 OMR (Signal Congestion)
          </button>
          <button
            onClick={() => handleQuickPreset('Anna Nagar', 13.0878, 80.2145, 15, 'Anna Nagar')}
            className="text-[11px] px-2.5 py-1 rounded-lg bg-cyan-950/70 hover:bg-cyan-900/80 text-cyan-300 border border-cyan-800/80 shrink-0 cursor-pointer transition-colors"
          >
            💧 Anna Nagar (Water Main)
          </button>
          <button
            onClick={() => handleQuickPreset('Guindy Kathipara', 13.0067, 80.2025, 15, 'Kathipara')}
            className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-900/90 hover:bg-slate-800 text-slate-300 shrink-0 cursor-pointer border border-slate-700/80"
          >
            🌉 Guindy (Flyover)
          </button>
          <button
            onClick={() => handleQuickPreset('Marina Beach', 13.0500, 80.2824, 15, 'Marina')}
            className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-900/90 hover:bg-slate-800 text-slate-300 shrink-0 cursor-pointer border border-slate-700/80"
          >
            🏖️ Marina (Solid Waste)
          </button>
          <button
            onClick={() => handleQuickPreset('Ennore AQI', 13.1986, 80.3245, 13, 'Ennore')}
            className="text-[11px] px-2.5 py-1 rounded-lg bg-purple-950/70 hover:bg-purple-900/80 text-purple-300 border border-purple-800/80 shrink-0 cursor-pointer transition-colors"
          >
            🏭 Ennore (AQI 218)
          </button>
        </div>

        {/* Row 3: Layer Switcher & Sector Filter */}
        <div className="flex flex-wrap items-center justify-between gap-2 pointer-events-auto">
          {/* Layer Filters */}
          <div className="flex items-center space-x-1 bg-[#0b1424]/90 backdrop-blur-md p-1 rounded-xl border border-slate-700/80 shadow-lg">
            <button
              onClick={() => setActiveLayerFilter('all')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                activeLayerFilter === 'all' ? 'bg-cyan-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All Layers
            </button>
            <button
              onClick={() => setActiveLayerFilter('issues')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                activeLayerFilter === 'issues' ? 'bg-rose-500/30 text-rose-300 border border-rose-500/40' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              🔴 Issues ({filteredIssues.length})
            </button>
            <button
              onClick={() => setActiveLayerFilter('sensors')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                activeLayerFilter === 'sensors' ? 'bg-cyan-500/30 text-cyan-300 border border-cyan-500/40' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              🔵 IoT Mesh ({filteredSensors.length})
            </button>
          </div>

          {/* Category Selector */}
          <div className="flex items-center space-x-2 bg-[#0b1424]/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700/80 shadow-lg">
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="all" className="bg-slate-900 text-slate-200">All Sectors</option>
              <option value="Road Damage" className="bg-slate-900 text-slate-200">Road Damage</option>
              <option value="Drainage" className="bg-slate-900 text-slate-200">Storm Drainage (Floods)</option>
              <option value="Water" className="bg-slate-900 text-slate-200">Water Supply</option>
              <option value="Traffic" className="bg-slate-900 text-slate-200">Traffic & Signals</option>
              <option value="Waste" className="bg-slate-900 text-slate-200">Solid Waste</option>
              <option value="Streetlight" className="bg-slate-900 text-slate-200">Streetlights</option>
            </select>
          </div>

          {/* Legend */}
          <div className="hidden md:flex items-center space-x-3 bg-[#0b1424]/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700/80 shadow-lg text-[11px] text-slate-300 font-mono">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> P1 Critical
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> P2 High
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> IoT Node
            </span>
          </div>
        </div>

        {/* Search Not Found Banner with quick AI prompt */}
        {searchNotFoundMessage && (
          <div className="bg-slate-900/95 border border-amber-500/50 p-3 rounded-xl shadow-xl flex items-center justify-between pointer-events-auto text-xs text-slate-200 animate-in fade-in">
            <span>{searchNotFoundMessage}</span>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setAiAssistantDefaultPrompt(`Analyze problem in state/district: ${searchQuery}`);
                  setIsAiModalOpen(true);
                  setSearchNotFoundMessage(null);
                }}
                className="px-2.5 py-1 rounded bg-indigo-600 text-white font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" /> Ask AI
              </button>
              <button
                onClick={() => setSearchNotFoundMessage(null)}
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Actual Leaflet Map Canvas */}
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Floating Detail Drawer / Modal for Clicked Item */}
      {activeModalItem && (
        <div className="absolute bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-[460px] max-h-[85%] z-[1100] bg-[#0b1424]/95 backdrop-blur-xl border border-slate-700 rounded-2xl shadow-2xl p-5 overflow-y-auto transition-all animate-in fade-in slide-in-from-bottom-4">
          <div className="flex items-start justify-between border-b border-slate-800 pb-3 mb-4">
            <div className="flex items-center space-x-2">
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                activeModalItem.type === 'issue'
                  ? activeModalItem.data.severity === 'CRITICAL' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
              }`}>
                {activeModalItem.type === 'issue' ? `CIVIC ISSUE ${activeModalItem.data.id}` : `IOT SENSOR NODE`}
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {activeModalItem.type === 'issue' ? activeModalItem.data.priority : activeModalItem.data.sensor_type}
              </span>
            </div>
            <button
              onClick={() => setActiveModalItem(null)}
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {activeModalItem.type === 'issue' ? (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-white leading-snug">
                  {activeModalItem.data.title}
                </h3>
                <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  {activeModalItem.data.zone}
                </p>
              </div>

              {/* AI Risk Score Bar */}
              <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-400" /> Multi-Factor AI Risk Score
                  </span>
                  <span className="font-mono font-bold text-rose-400 text-sm">
                    {activeModalItem.data.ai_score} / 100
                  </span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 via-rose-500 to-red-600 transition-all duration-500"
                    style={{ width: `${activeModalItem.data.ai_score}%` }}
                  />
                </div>
                <div className="flex justify-between items-center text-[10px] text-slate-400 mt-2 font-mono">
                  <span>Severity: {activeModalItem.data.severity}</span>
                  <span>Impact: {activeModalItem.data.affected_citizens.toLocaleString()} Citizens</span>
                  <span>Cluster: {activeModalItem.data.cluster_count} Reports</span>
                </div>
              </div>

              {/* Problem Description */}
              <div className="text-xs text-slate-300 bg-slate-900/50 p-3 rounded-xl border border-slate-800/80 leading-relaxed">
                {activeModalItem.data.description}
              </div>

              {/* Recommended Action */}
              <div className="bg-cyan-950/30 border border-cyan-800/40 p-3 rounded-xl">
                <div className="flex items-center justify-between mb-1">
                  <div className="text-[11px] font-bold text-cyan-300 flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-cyan-400" /> AI Recommended Action
                  </div>
                  <button
                    onClick={() => {
                      setAiAssistantDefaultPrompt(`Provide immediate operational execution plan for problem: ${activeModalItem.data.title} in ${activeModalItem.data.zone}`);
                      setIsAiModalOpen(true);
                    }}
                    className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/40 font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Sparkles className="w-3 h-3" /> Deep AI Analysis
                  </button>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  {activeModalItem.data.recommended_action}
                </p>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2.5 pt-2 border-t border-cyan-900/40">
                  <span className="flex items-center gap-1 text-slate-300">
                    <Coins className="w-3.5 h-3.5 text-amber-400" /> Est. Cost: <strong className="text-amber-300">{activeModalItem.data.estimated_cost_inr}</strong>
                  </span>
                  <span className="flex items-center gap-1 text-slate-400 font-mono">
                    Status: <span className="text-cyan-300 font-semibold">{activeModalItem.data.status}</span>
                  </span>
                </div>
              </div>

              {/* Authority 1-Click Action Buttons */}
              <div className="pt-2">
                <div className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold mb-2 flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5 text-cyan-400" /> Authority Action Dispatch
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    disabled={actionLoading || activeModalItem.data.status === 'Assigned'}
                    onClick={() => handleStatusChange(activeModalItem.data.id, 'Assigned')}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      activeModalItem.data.status === 'Assigned'
                        ? 'bg-indigo-600 text-white font-bold'
                        : 'bg-slate-800 hover:bg-indigo-900/50 text-slate-200 border border-slate-700'
                    }`}
                  >
                    Assign Crew
                  </button>
                  <button
                    disabled={actionLoading || activeModalItem.data.status === 'In Progress'}
                    onClick={() => handleStatusChange(activeModalItem.data.id, 'In Progress')}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      activeModalItem.data.status === 'In Progress'
                        ? 'bg-amber-600 text-white font-bold'
                        : 'bg-slate-800 hover:bg-amber-900/50 text-slate-200 border border-slate-700'
                    }`}
                  >
                    Start Work
                  </button>
                  <button
                    disabled={actionLoading || activeModalItem.data.status === 'Resolved'}
                    onClick={() => handleStatusChange(activeModalItem.data.id, 'Resolved')}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      activeModalItem.data.status === 'Resolved'
                        ? 'bg-emerald-600 text-white font-bold'
                        : 'bg-slate-800 hover:bg-emerald-900/50 text-slate-200 border border-slate-700'
                    }`}
                  >
                    Resolve
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Sensor Details */
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-white leading-snug">
                  {activeModalItem.data.name}
                </h3>
                <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                  {activeModalItem.data.location} ({activeModalItem.data.zone})
                </p>
              </div>

              <div className="bg-slate-900/90 p-4 rounded-xl border border-slate-800 text-center">
                <span className="text-xs text-slate-400 uppercase tracking-wider font-mono">Live Telemetry Reading</span>
                <div className="text-3xl font-extrabold text-cyan-300 font-mono my-2">
                  {activeModalItem.data.value} <span className="text-base font-normal text-slate-400">{activeModalItem.data.unit}</span>
                </div>
                <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold font-mono ${
                  activeModalItem.data.status === 'NORMAL' ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800' : 'bg-rose-950/60 text-rose-300 border border-rose-800 animate-pulse'
                }`}>
                  <Radio className="w-3 h-3" /> Status: {activeModalItem.data.status}
                </div>
              </div>

              <div className="bg-slate-900/50 p-3 rounded-xl border border-slate-800 text-xs space-y-2 text-slate-300 font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-400">Sensor ID:</span>
                  <span className="text-slate-200 font-semibold">{activeModalItem.data.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Normal Range:</span>
                  <span>{activeModalItem.data.normal_min} - {activeModalItem.data.normal_max} {activeModalItem.data.unit}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Coordinates:</span>
                  <span>{activeModalItem.data.latitude.toFixed(4)}°N, {activeModalItem.data.longitude.toFixed(4)}°E</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Last Telemetry Packet:</span>
                  <span className="text-cyan-400">{new Date(activeModalItem.data.last_updated).toLocaleTimeString()}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* AI Urban Assistant Modal */}
      <AiAssistantModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        onFlyToLocation={handleFlyFromAi}
        issues={issues}
        defaultQuery={aiAssistantDefaultPrompt}
      />

      {/* State & District Problem Matrix Modal */}
      <StateProblemMatrixModal
        isOpen={isStateMatrixOpen}
        onClose={() => setIsStateMatrixOpen(false)}
        issues={issues}
        onFlyToIssue={(issue) => {
          if (mapInstanceRef.current) {
            mapInstanceRef.current.flyTo([issue.latitude, issue.longitude], 15, { duration: 1.2 });
          }
          setActiveModalItem({ type: 'issue', data: issue });
          if (onSelectIssue) onSelectIssue(issue);
        }}
        onAskAiAboutProblem={(prompt) => {
          setAiAssistantDefaultPrompt(prompt);
          setIsAiModalOpen(true);
        }}
      />
    </div>
  );
};
