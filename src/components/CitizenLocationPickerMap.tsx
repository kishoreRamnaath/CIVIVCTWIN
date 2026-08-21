import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import {
  Compass,
  Crosshair,
  Loader2,
  MapPin,
  Navigation,
  Search,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Maximize2,
  Minimize2,
  Edit3,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';

export interface LandmarkData {
  id: string;
  name: string;
  area: string;
  zone: string;
  ward: string;
  lat: number;
  lng: number;
  category: 'transit' | 'central' | 'south' | 'north' | 'commercial';
  description?: string;
}

// Curated list of prominent Greater Chennai Corporation landmarks
export const CHENNAI_LANDMARKS: LandmarkData[] = [
  {
    id: 'lm-tnagar',
    name: 'Usman Road Flyover, T. Nagar',
    area: 'T. Nagar Commercial Hub',
    zone: 'Zone 10 (Kodambakkam)',
    ward: 'Ward 117',
    lat: 13.0418,
    lng: 80.2337,
    category: 'central',
    description: 'High-density retail & pedestrian corridor, South Usman Rd',
  },
  {
    id: 'lm-annanagar',
    name: 'Anna Nagar Roundtana & 2nd Avenue',
    area: 'Anna Nagar West',
    zone: 'Zone 8 (Anna Nagar)',
    ward: 'Ward 104',
    lat: 13.0850,
    lng: 80.2101,
    category: 'central',
    description: 'Major arterial roundabout & commercial intersection',
  },
  {
    id: 'lm-guindy',
    name: 'Kathipara Multi-Tier Flyover Junction, Guindy',
    area: 'Guindy Industrial Estate',
    zone: 'Zone 9 (Guindy / Teynampet)',
    ward: 'Ward 121',
    lat: 13.0067,
    lng: 80.2024,
    category: 'transit',
    description: 'Asia’s largest cloverleaf interchange connecting GST, Mount Rd & Inner Ring',
  },
  {
    id: 'lm-velachery',
    name: 'Velachery 100 Feet Bypass Road',
    area: 'Velachery South',
    zone: 'Zone 13 (Adyar / Velachery)',
    ward: 'Ward 177',
    lat: 12.9815,
    lng: 80.2180,
    category: 'south',
    description: 'High-traffic bypass connecting Guindy and OMR IT Corridor',
  },
  {
    id: 'lm-omr',
    name: 'OMR IT Corridor, Thoraipakkam Junction',
    area: 'Rajiv Gandhi Salai (OMR)',
    zone: 'Zone 14 (Perungudi)',
    ward: 'Ward 184',
    lat: 12.9348,
    lng: 80.2312,
    category: 'south',
    description: 'Primary technology corridor with high bus and commuter volume',
  },
  {
    id: 'lm-mylapore',
    name: 'Mylapore Luz Corner & Kutchery Road',
    area: 'Mylapore Cultural Zone',
    zone: 'Zone 9 (Teynampet / Mylapore)',
    ward: 'Ward 124',
    lat: 13.0336,
    lng: 80.2676,
    category: 'central',
    description: 'Heritage street junction near Kapaleeshwarar Temple',
  },
  {
    id: 'lm-central',
    name: 'Puratchi Thalaivar Dr. MGR Central / Ripon Building',
    area: 'Park Town / George Town',
    zone: 'Zone 5 (Royapuram / Central)',
    ward: 'Ward 58',
    lat: 13.0827,
    lng: 80.2755,
    category: 'north',
    description: 'Greater Chennai Corporation headquarters and primary railway terminal',
  },
  {
    id: 'lm-koyambedu',
    name: 'Koyambedu CMBT Junction & Market Road',
    area: 'Koyambedu Inter-State Bus Hub',
    zone: 'Zone 7 (Ambattur / Koyambedu)',
    ward: 'Ward 127',
    lat: 13.0694,
    lng: 80.1948,
    category: 'transit',
    description: 'Major regional bus terminal and wholesale vegetable/fruit market',
  },
  {
    id: 'lm-adyar',
    name: 'Adyar LB Road & Shastri Nagar Corner',
    area: 'Adyar Residential Hub',
    zone: 'Zone 13 (Adyar)',
    ward: 'Ward 173',
    lat: 13.0012,
    lng: 80.2565,
    category: 'south',
    description: 'Lattice Bridge Road commercial & residential corridor',
  },
  {
    id: 'lm-marina',
    name: 'Marina Beach Kamarajar Salai Promenade',
    area: 'Triplicane / Marina Waterfront',
    zone: 'Zone 9 (Teynampet)',
    ward: 'Ward 115',
    lat: 13.0500,
    lng: 80.2824,
    category: 'central',
    description: 'Arterial coastal boulevard with high tourist and transit footfall',
  },
  {
    id: 'lm-porur',
    name: 'Porur Signal & Arcot Road Junction',
    area: 'Porur West Corridor',
    zone: 'Zone 11 (Valasaravakkam / Porur)',
    ward: 'Ward 151',
    lat: 13.0382,
    lng: 80.1565,
    category: 'transit',
    description: 'Major transit choke point connecting Mount-Poonamallee and Arcot Road',
  },
  {
    id: 'lm-sholinganallur',
    name: 'Sholinganallur Junction, OMR & ECR Link',
    area: 'Sholinganallur IT SEZ',
    zone: 'Zone 15 (Sholinganallur)',
    ward: 'Ward 197',
    lat: 12.9010,
    lng: 80.2279,
    category: 'south',
    description: 'Southern tech hub linking OMR to East Coast Road',
  },
  {
    id: 'lm-egmore',
    name: 'Egmore Gandhi Irwin Road & Railway Station',
    area: 'Egmore Central',
    zone: 'Zone 5 (Central / Egmore)',
    ward: 'Ward 61',
    lat: 13.0802,
    lng: 80.2608,
    category: 'north',
    description: 'Secondary intercity railway terminal and hospital district',
  },
  {
    id: 'lm-nungambakkam',
    name: 'Nungambakkam High Road & Sterling Road',
    area: 'Nungambakkam Diplomatic Corridor',
    zone: 'Zone 9 (Nungambakkam)',
    ward: 'Ward 110',
    lat: 13.0569,
    lng: 80.2425,
    category: 'central',
    description: 'Prime commercial avenue and institutional center',
  },
  {
    id: 'lm-alandur',
    name: 'Alandur Metro Intermodal Hub & GST Road',
    area: 'Alandur / St. Thomas Mount',
    zone: 'Zone 12 (Alandur)',
    ward: 'Ward 160',
    lat: 13.0041,
    lng: 80.2015,
    category: 'transit',
    description: 'Elevated dual-line interchange for Chennai Metro Phase 1 & 2',
  },
];

// Helper to calculate distance between two coordinates in kilometers (Haversine formula)
function getDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Radius of the Earth in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Find closest landmark in Chennai
export function findClosestLandmark(lat: number, lng: number): { landmark: LandmarkData; distanceKm: number } {
  let closest = CHENNAI_LANDMARKS[0];
  let minDistance = getDistanceKm(lat, lng, closest.lat, closest.lng);

  for (const lm of CHENNAI_LANDMARKS) {
    const dist = getDistanceKm(lat, lng, lm.lat, lm.lng);
    if (dist < minDistance) {
      minDistance = dist;
      closest = lm;
    }
  }

  return { landmark: closest, distanceKm: minDistance };
}

interface CitizenLocationPickerMapProps {
  value: string;
  onChange: (landmarkString: string, details?: { lat: number; lng: number; area?: string; zone?: string; ward?: string }) => void;
}

export const CitizenLocationPickerMap: React.FC<CitizenLocationPickerMapProps> = ({
  value,
  onChange,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const accuracyCircleRef = useRef<L.Circle | null>(null);

  // States
  const [selectedCoords, setSelectedCoords] = useState<{ lat: number; lng: number }>({
    lat: 13.0418,
    lng: 80.2337, // default: T. Nagar, Chennai
  });
  const [activeLandmark, setActiveLandmark] = useState<LandmarkData | null>(CHENNAI_LANDMARKS[0]);
  const [customSubAddress, setCustomSubAddress] = useState<string>('');
  const [isGpsLocating, setIsGpsLocating] = useState<boolean>(false);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [gpsSource, setGpsSource] = useState<'live-gps' | 'map-click' | 'landmark-pin'>('landmark-pin');
  const [locationStatusMessage, setLocationStatusMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<'all' | 'central' | 'south' | 'transit' | 'north'>('all');
  const [isCustomizing, setIsCustomizing] = useState<boolean>(false);
  const [isMapExpanded, setIsMapExpanded] = useState<boolean>(false);

  // Reverse Geocoding with OpenStreetMap Nominatim with fast timeout & offline fallback
  const reverseGeocode = useCallback(
    async (lat: number, lng: number, source: 'live-gps' | 'map-click') => {
      let resolvedLandmarkName = '';
      let resolvedZone = '';
      let resolvedWard = '';
      let resolvedArea = '';

      const { landmark: closest, distanceKm } = findClosestLandmark(lat, lng);

      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2800);

        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
          { signal: controller.signal }
        );
        clearTimeout(timeoutId);

        if (response.ok) {
          const data = await response.json();
          const road = data.address?.road || data.address?.pedestrian || data.address?.street || '';
          const suburb = data.address?.suburb || data.address?.neighbourhood || data.address?.city_district || '';
          const city = data.address?.city || data.address?.state_district || 'Chennai';

          if (road && suburb) {
            resolvedLandmarkName = `${road}, ${suburb}, ${city}`;
            resolvedArea = `${road}, ${suburb}`;
          } else if (suburb) {
            resolvedLandmarkName = `${suburb} (Near ${closest.name})`;
            resolvedArea = suburb;
          }
        }
      } catch (err) {
        // Silently fall back to Chennai municipal landmark database
      }

      // If online reverse geocoding didn't yield a full landmark or timed out, use nearest landmark calculation
      if (!resolvedLandmarkName) {
        if (distanceKm < 0.2) {
          resolvedLandmarkName = closest.name;
          resolvedZone = closest.zone;
          resolvedWard = closest.ward;
          resolvedArea = closest.area;
        } else if (distanceKm < 1.5) {
          resolvedLandmarkName = `Near ${closest.name} (${Math.round(distanceKm * 1000)}m)`;
          resolvedZone = closest.zone;
          resolvedWard = closest.ward;
          resolvedArea = closest.area;
        } else {
          resolvedLandmarkName = `${closest.area} (GPS: ${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E)`;
          resolvedZone = closest.zone;
          resolvedWard = closest.ward;
          resolvedArea = closest.area;
        }
      }

      setActiveLandmark({
        id: `detected-${Date.now()}`,
        name: resolvedLandmarkName,
        area: resolvedArea || closest.area,
        zone: resolvedZone || closest.zone,
        ward: resolvedWard || closest.ward,
        lat,
        lng,
        category: closest.category,
      });

      setGpsSource(source);
      onChange(resolvedLandmarkName, {
        lat,
        lng,
        area: resolvedArea || closest.area,
        zone: resolvedZone || closest.zone,
        ward: resolvedWard || closest.ward,
      });
    },
    [onChange]
  );

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [selectedCoords.lat, selectedCoords.lng],
        zoom: 14,
        zoomControl: false,
        attributionControl: false,
      });

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      // CartoDB Voyager Basemap
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager_labels_under/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
        subdomains: 'abcd',
      }).addTo(map);

      // Custom animated pulse marker icon
      const createCustomIcon = (isGps: boolean) =>
        L.divIcon({
          className: 'custom-citizen-pin',
          html: `
            <div style="position: relative; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center;">
              <div style="position: absolute; inset: 0; border-radius: 9999px; background: ${
                isGps ? 'rgba(62,207,142,0.35)' : 'rgba(255,122,61,0.35)'
              }; animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
              <div style="position: relative; width: 28px; height: 28px; border-radius: 9999px; background: ${
                isGps ? '#3ecf8e' : '#ff7a3d'
              }; border: 3px solid #ffffff; box-shadow: 0 4px 14px rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; color: #0a1628; font-weight: bold; font-size: 13px;">
                📍
              </div>
            </div>
          `,
          iconSize: [36, 36],
          iconAnchor: [18, 18],
        });

      // Draggable marker
      const marker = L.marker([selectedCoords.lat, selectedCoords.lng], {
        draggable: true,
        icon: createCustomIcon(false),
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        setSelectedCoords({ lat: pos.lat, lng: pos.lng });
        reverseGeocode(pos.lat, pos.lng, 'map-click');
      });

      map.on('click', (e: L.LeafletMouseEvent) => {
        const { lat, lng } = e.latlng;
        marker.setLatLng([lat, lng]);
        setSelectedCoords({ lat, lng });
        if (accuracyCircleRef.current) {
          accuracyCircleRef.current.remove();
          accuracyCircleRef.current = null;
        }
        reverseGeocode(lat, lng, 'map-click');
      });

      markerRef.current = marker;
      mapInstanceRef.current = map;

      // Plot static landmark icons on the map
      CHENNAI_LANDMARKS.forEach((lm) => {
        const landmarkMarker = L.circleMarker([lm.lat, lm.lng], {
          radius: 6,
          fillColor: '#38bdf8',
          color: '#ffffff',
          weight: 2,
          opacity: 0.9,
          fillOpacity: 0.8,
        }).addTo(map);

        landmarkMarker.bindTooltip(
          `<div class="font-sans font-bold text-xs text-slate-900">${lm.name}</div><div class="text-[10px] text-slate-600">${lm.zone}</div>`,
          { direction: 'top', offset: [0, -6] }
        );

        landmarkMarker.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          handleSelectLandmark(lm);
        });
      });
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [reverseGeocode]);

  // Keep map size aligned on resize or toggle
  useEffect(() => {
    if (mapInstanceRef.current) {
      setTimeout(() => {
        mapInstanceRef.current?.invalidateSize();
      }, 200);
    }
  }, [isMapExpanded]);

  // Handle selecting a predefined landmark
  const handleSelectLandmark = (landmark: LandmarkData) => {
    setActiveLandmark(landmark);
    setSelectedCoords({ lat: landmark.lat, lng: landmark.lng });
    setGpsSource('landmark-pin');
    setGpsAccuracy(null);

    if (mapInstanceRef.current && markerRef.current) {
      markerRef.current.setLatLng([landmark.lat, landmark.lng]);
      mapInstanceRef.current.setView([landmark.lat, landmark.lng], 15, { animate: true });
    }

    if (accuracyCircleRef.current) {
      accuracyCircleRef.current.remove();
      accuracyCircleRef.current = null;
    }

    const finalAddress = customSubAddress.trim()
      ? `${landmark.name} (${customSubAddress.trim()})`
      : landmark.name;

    onChange(finalAddress, {
      lat: landmark.lat,
      lng: landmark.lng,
      area: landmark.area,
      zone: landmark.zone,
      ward: landmark.ward,
    });
    setLocationStatusMessage(`✓ Selected: ${landmark.name}`);
    setTimeout(() => setLocationStatusMessage(null), 3500);
  };

  // Detect Live Current Location using HTML5 Geolocation API
  const handleDetectCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    setIsGpsLocating(true);
    setLocationStatusMessage('📡 Acquiring high-precision GPS satellite fix...');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;

        // Check if within reasonable distance of Chennai/India, else support worldwide or snap to Chennai
        const userLat = latitude;
        const userLng = longitude;

        setSelectedCoords({ lat: userLat, lng: userLng });
        setGpsAccuracy(Math.round(accuracy));
        setGpsSource('live-gps');

        if (mapInstanceRef.current && markerRef.current) {
          markerRef.current.setLatLng([userLat, userLng]);
          mapInstanceRef.current.setView([userLat, userLng], 16, { animate: true });

          // Show accuracy circle
          if (accuracyCircleRef.current) {
            accuracyCircleRef.current.remove();
          }
          accuracyCircleRef.current = L.circle([userLat, userLng], {
            radius: Math.min(accuracy, 200),
            color: '#3ecf8e',
            fillColor: '#3ecf8e',
            fillOpacity: 0.15,
            weight: 1.5,
          }).addTo(mapInstanceRef.current);
        }

        reverseGeocode(userLat, userLng, 'live-gps');
        setIsGpsLocating(false);
        setLocationStatusMessage(`✨ GPS Location Locked! (Accuracy: ±${Math.round(accuracy)}m)`);
        setTimeout(() => setLocationStatusMessage(null), 4000);
      },
      (error) => {
        setIsGpsLocating(false);
        console.warn('Geolocation error:', error);
        let msg = 'Unable to retrieve location.';
        if (error.code === error.PERMISSION_DENIED) {
          msg = 'Location permission denied. Click anywhere on the map to pin your location.';
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          msg = 'GPS signal unavailable. You can click on the map to place your pin.';
        } else if (error.code === error.TIMEOUT) {
          msg = 'Location request timed out. Please select your landmark from the map below.';
        }
        setLocationStatusMessage(msg);
        setTimeout(() => setLocationStatusMessage(null), 5000);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  // Filter landmarks by search and category
  const filteredLandmarks = CHENNAI_LANDMARKS.filter((lm) => {
    const matchesCategory =
      selectedCategoryFilter === 'all' || lm.category === selectedCategoryFilter;
    const matchesSearch =
      !searchQuery.trim() ||
      lm.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lm.area.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lm.zone.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-3">
      {/* Top Header with "Use Current GPS Location" Button */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#ff7a3d]" />
          <span className="text-slate-200 font-semibold text-xs">
            3. Incident Location & Landmark <span className="text-red-400">*</span>
          </span>
          <span className="text-[10px] text-slate-500 hidden sm:inline font-ibm">
            (Auto-detected via Map or GPS)
          </span>
        </div>

        {/* Action Button: Auto-detect GPS Current Location */}
        <button
          id="btn-detect-current-location"
          type="button"
          onClick={handleDetectCurrentLocation}
          disabled={isGpsLocating}
          className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#3ecf8e]/20 via-[#3ecf8e]/10 to-cyan-500/20 hover:from-[#3ecf8e]/30 hover:to-cyan-500/30 border border-[#3ecf8e]/40 text-[#3ecf8e] hover:text-white text-[11px] font-bold flex items-center space-x-1.5 transition-all shadow-sm cursor-pointer disabled:opacity-50"
          title="Detect and pinpoint your real-time GPS location on the map"
        >
          {isGpsLocating ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#3ecf8e]" />
              <span>Locking GPS Satellite Fix...</span>
            </>
          ) : (
            <>
              <Navigation className="w-3.5 h-3.5 text-[#3ecf8e] animate-pulse" />
              <span>📍 Detect My Current Location</span>
            </>
          )}
        </button>
      </div>

      {/* Location Status Alert Toast */}
      {locationStatusMessage && (
        <div className="p-2.5 rounded-lg bg-slate-900 border border-[#3ecf8e]/40 text-[11px] text-[#3ecf8e] flex items-center justify-between animate-fadeIn shadow">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{locationStatusMessage}</span>
          </div>
        </div>
      )}

      {/* Highlighted Detected Landmark Box (Shows instead of having to type) */}
      <div className="p-3.5 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border border-slate-800 rounded-xl space-y-2.5 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="text-[10px] font-ibm font-bold uppercase tracking-wider text-[#ffb088]">
                Detected Landmark & Civic Grid
              </span>
              <span
                className={`text-[9px] font-mono px-2 py-0.2 rounded-full border font-bold ${
                  gpsSource === 'live-gps'
                    ? 'bg-[#3ecf8e]/20 text-[#3ecf8e] border-[#3ecf8e]/40'
                    : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                }`}
              >
                {gpsSource === 'live-gps' ? '🛰️ Live GPS Locked' : '📍 Map Pin Selected'}
              </span>
              {gpsAccuracy && (
                <span className="text-[9px] font-mono text-slate-400">
                  (±{gpsAccuracy}m precision)
                </span>
              )}
            </div>

            {/* Prominent Landmark Display */}
            <div className="text-sm font-bold text-white flex items-center space-x-2">
              <MapPin className="w-4 h-4 text-[#ff7a3d] shrink-0" />
              <span className="truncate max-w-md">{value || activeLandmark?.name || 'Usman Road Flyover, T. Nagar'}</span>
            </div>

            {/* Sub-details: Zone, Ward, Coordinates */}
            <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400 font-ibm pt-0.5">
              <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300">
                {activeLandmark?.zone || 'Zone 10 (Kodambakkam)'}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300">
                {activeLandmark?.ward || 'Ward 117'}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-cyan-400">
                Lat: {selectedCoords.lat.toFixed(4)}°, Lng: {selectedCoords.lng.toFixed(4)}°
              </span>
            </div>
          </div>

          {/* Quick Edit Specific Note (e.g. Near Pillar 42) */}
          <button
            type="button"
            onClick={() => setIsCustomizing(!isCustomizing)}
            className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10.5px] text-slate-300 hover:text-white flex items-center space-x-1 transition-all cursor-pointer shrink-0"
            title="Add specific location notes (e.g. Near Pillar 140, Opposite Bus Stand)"
          >
            <Edit3 className="w-3 h-3 text-[#ff7a3d]" />
            <span>{isCustomizing ? 'Hide Note' : 'Add Note'}</span>
          </button>
        </div>

        {/* Optional Sub-Address / Specific Pillar Input */}
        {isCustomizing && (
          <div className="pt-2 border-t border-slate-800 space-y-1 animate-fadeIn">
            <label className="text-[10px] text-slate-400 flex items-center justify-between">
              <span>Specific Landmark Note / Pillar / Gate:</span>
              <span className="text-[9px] text-slate-500 font-mono">Appends to landmark name</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={customSubAddress}
                onChange={(e) => {
                  setCustomSubAddress(e.target.value);
                  const baseName = activeLandmark?.name || value.split(' (')[0];
                  const final = e.target.value.trim() ? `${baseName} (${e.target.value.trim()})` : baseName;
                  onChange(final, {
                    lat: selectedCoords.lat,
                    lng: selectedCoords.lng,
                    area: activeLandmark?.area,
                    zone: activeLandmark?.zone,
                    ward: activeLandmark?.ward,
                  });
                }}
                placeholder="e.g. Near Metro Pillar 142 / Opp. Saravana Stores"
                className="flex-1 bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-[#ff7a3d]"
              />
              <button
                type="button"
                onClick={() => setIsCustomizing(false)}
                className="px-3 py-1 bg-[#ff7a3d] text-slate-950 font-bold text-xs rounded hover:bg-[#ff8f59] cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Interactive Map Section */}
      <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-md">
        {/* Map Header Toolbar: Search & Quick Zone Filter */}
        <div className="p-2.5 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          {/* In-Map Search Box */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search landmark or area (e.g., T. Nagar, Guindy, OMR)..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-2.5 py-1 text-[11px] text-slate-200 placeholder-slate-500 focus:outline-none focus:border-[#ff7a3d]"
            />
          </div>

          {/* Quick Zone Filter Chips */}
          <div className="flex items-center space-x-1 text-[10px]">
            {(['all', 'central', 'south', 'transit', 'north'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategoryFilter(cat)}
                className={`px-2 py-0.5 rounded capitalize transition-all cursor-pointer ${
                  selectedCategoryFilter === cat
                    ? 'bg-[#ff7a3d] text-slate-950 font-bold shadow'
                    : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}

            {/* Expand / Collapse Map Toggle */}
            <button
              type="button"
              onClick={() => setIsMapExpanded(!isMapExpanded)}
              className="p-1 rounded bg-slate-950 border border-slate-800 text-slate-400 hover:text-white cursor-pointer ml-1"
              title={isMapExpanded ? 'Collapse Map' : 'Expand Map View'}
            >
              {isMapExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Leaflet Map Canvas */}
        <div className="relative">
          <div
            ref={mapContainerRef}
            className={`w-full transition-all duration-300 ${
              isMapExpanded ? 'h-80' : 'h-52'
            }`}
            style={{ zIndex: 1 }}
          />

          {/* Map Helper Overlay Badge */}
          <div className="absolute top-2 left-2 z-[400] bg-slate-950/85 backdrop-blur-md px-2.5 py-1 rounded-md border border-slate-800 text-[10px] text-slate-300 flex items-center space-x-1.5 pointer-events-none shadow">
            <span className="w-2 h-2 rounded-full bg-[#ff7a3d] animate-pulse" />
            <span>Click anywhere or drag pin to relocate</span>
          </div>

          {/* Fast Center on Pin Button */}
          <button
            type="button"
            onClick={() => {
              if (mapInstanceRef.current) {
                mapInstanceRef.current.setView([selectedCoords.lat, selectedCoords.lng], 16, { animate: true });
              }
            }}
            className="absolute bottom-2 left-2 z-[400] bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white px-2.5 py-1 rounded text-[10px] font-ibm flex items-center space-x-1 shadow cursor-pointer"
          >
            <Crosshair className="w-3 h-3 text-[#3ecf8e]" />
            <span>Center on Pin</span>
          </button>
        </div>

        {/* Quick Landmark Hotspots Horizontal Carousel */}
        <div className="p-2 bg-slate-950 border-t border-slate-800">
          <div className="flex items-center justify-between mb-1 text-[10px] text-slate-400">
            <span className="font-semibold flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-[#ff7a3d]" />
              <span>Tap to Snap to Popular Chennai Landmarks ({filteredLandmarks.length}):</span>
            </span>
            <span className="text-[9px] text-slate-500 hidden sm:inline">1-Click Auto-Fill</span>
          </div>

          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 scrollbar-thin">
            {filteredLandmarks.map((lm) => {
              const isSelected = activeLandmark?.id === lm.id;
              return (
                <button
                  key={lm.id}
                  type="button"
                  onClick={() => handleSelectLandmark(lm)}
                  className={`px-2.5 py-1 rounded-lg border text-left text-[10.5px] whitespace-nowrap transition-all cursor-pointer shrink-0 flex items-center space-x-1.5 ${
                    isSelected
                      ? 'bg-[#ff7a3d]/20 border-[#ff7a3d] text-white font-bold shadow-sm'
                      : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <span className="text-xs">📍</span>
                  <span>{lm.name.split(',')[0]}</span>
                  <span className="text-[9px] text-slate-500 font-mono">({lm.area.split(' ')[0]})</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
