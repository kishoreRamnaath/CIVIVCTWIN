import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export interface User {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: 'Citizen' | 'Authority' | 'Administrator';
  created_at: string;
}

export interface CivicIssue {
  id: string;
  title: string;
  description: string;
  category: 'Road Damage' | 'Drainage' | 'Waste' | 'Traffic' | 'Streetlight' | 'Water' | 'Other';
  latitude: number;
  longitude: number;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  ai_score: number; // 0-100
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  status: 'Reported' | 'Investigating' | 'Assigned' | 'In Progress' | 'Resolved';
  reported_by: string;
  affected_citizens: number;
  estimated_cost_inr: string;
  recommended_action: string;
  cluster_count: number; // merged reports
  zone: string;
  created_at: string;
  updated_at: string;
}

export interface Sensor {
  id: string;
  name: string;
  sensor_type: 'Temperature' | 'Air Quality' | 'Water Pressure' | 'Traffic Flow' | 'Drainage Level' | 'Waste Bin Fill' | 'Road Vibration';
  location: string;
  zone: string;
  latitude: number;
  longitude: number;
  value: number;
  unit: string;
  status: 'NORMAL' | 'WARNING' | 'ANOMALY' | 'CRITICAL';
  normal_min: number;
  normal_max: number;
  last_updated: string;
}

export interface Prediction {
  id: string;
  issue_id?: string;
  title: string;
  prediction_type: 'Flood Risk' | 'Road Failure' | 'Water Leakage' | 'Transformer Overload' | 'Traffic Gridlock' | 'Waste Overflow';
  probability: number; // 0-100
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  predicted_time: string;
  affected_zone: string;
  recommendation: string;
  reason: string;
  ai_confidence: number;
  created_at: string;
}

export interface SimulationResult {
  id: string;
  scenario: string;
  parameters: {
    drainageImprovement: number;
    rainfall: number;
    trafficOptimization: number;
    infrastructureInvestment: number;
  };
  before_metrics: {
    floodRisk: number;
    trafficCongestion: number;
    commuteTime: number;
    drainageCapacity: number;
    aqi: number;
    emergencyResponseTime: number;
  };
  after_metrics: {
    floodRisk: number;
    trafficCongestion: number;
    commuteTime: number;
    drainageCapacity: number;
    aqi: number;
    emergencyResponseTime: number;
  };
  impact: {
    floodReduction: number;
    trafficReduction: number;
    responseImprovement: number;
    commuteSavedMin: number;
    economicSavingLakhs: number;
  };
  created_at: string;
}

export interface CitizenReport {
  id: string;
  user_id: string;
  user_name: string;
  title?: string;
  problem_statement?: string;
  issue_type: string;
  location: string;
  latitude: number;
  longitude: number;
  description: string;
  image?: string;
  status: 'Processing' | 'Merged' | 'Verified' | 'In Progress' | 'Resolved';
  ai_classification: string;
  ai_confidence: number;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  created_at: string;
}

export interface Alert {
  id: string;
  type: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'INFO';
  title: string;
  message: string;
  zone: string;
  source: 'AI Prediction' | 'IoT Sensor' | 'Citizen Fusion' | 'System';
  status: 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED';
  created_at: string;
}

export interface DatabaseSchema {
  users: User[];
  issues: CivicIssue[];
  sensors: Sensor[];
  predictions: Prediction[];
  simulations: SimulationResult[];
  citizen_reports: CitizenReport[];
  alerts: Alert[];
  system_metrics: {
    city_health_score: number;
    infrastructure_health: number;
    active_issues: number;
    active_sensors: number;
    critical_alerts: number;
    ai_predictions_count: number;
    last_computed: string;
  };
}

const DB_DIR = path.join(process.cwd(), 'database');
const DB_FILE = path.join(DB_DIR, 'civictwin.json');

// Password hash helper using standard crypto
export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password + 'civictwin_salt_2026').digest('hex');
}

// Initial seed data generator
function getInitialSeedData(): DatabaseSchema {
  // Center around Greater Chennai Corporation (GCC) & Tamil Nadu Smart City Hub (13.0827° N, 80.2707° E)
  const baseLat = 13.0827;
  const baseLng = 80.2707;

  const users: User[] = [
    {
      id: 'usr-auth-01',
      name: 'Dr. Ananya Sharma (GCC Commissioner)',
      email: 'authority@civictwin.gov.in',
      password_hash: hashPassword('admin123'),
      role: 'Authority',
      created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    },
    {
      id: 'usr-cit-01',
      name: 'Karthik Subramanian (Velachery Resident Activist)',
      email: 'citizen@civictwin.gov.in',
      password_hash: hashPassword('citizen123'),
      role: 'Citizen',
      created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    },
    {
      id: 'usr-adm-01',
      name: 'Chennai Smart City Operations Admin',
      email: 'admin@civictwin.gov.in',
      password_hash: hashPassword('admin123'),
      role: 'Administrator',
      created_at: new Date(Date.now() - 40 * 86400000).toISOString(),
    }
  ];

  const issues: CivicIssue[] = [
    {
      id: 'ISS-CHE-101',
      title: 'Usman Road & Pondy Bazaar Flyover Asphalt Shear & Deep Crater',
      description: 'Multiple deep structural craters and bitumen displacement along busy T. Nagar commercial zone causing heavy two-wheeler skidding risks and severe traffic bottlenecks.',
      category: 'Road Damage',
      latitude: 13.0418,
      longitude: 80.2337,
      severity: 'CRITICAL',
      ai_score: 94,
      priority: 'P1',
      status: 'In Progress',
      reported_by: 'Citizen Cluster (28 reports) & PWD Patrol',
      affected_citizens: 34500,
      estimated_cost_inr: '₹5.2 Lakh',
      recommended_action: 'Deploy emergency cold-mix patching crew and reinforce sub-base aggregate layer along Usman Road.',
      cluster_count: 28,
      zone: 'Zone 10 - T. Nagar (South Chennai)',
      created_at: new Date(Date.now() - 14 * 3600000).toISOString(),
      updated_at: new Date(Date.now() - 2 * 3600000).toISOString(),
    },
    {
      id: 'ISS-CHE-102',
      title: 'Velachery MRTS & Lake Stormwater Intake Culvert Blockage (D-14)',
      description: 'Severe accumulation of plastic silt and construction debris restricting outflow capacity by 88% into Pallikaranai marshland. High flash inundation risk during monsoonal cloudburst.',
      category: 'Drainage',
      latitude: 12.9815,
      longitude: 80.2180,
      severity: 'CRITICAL',
      ai_score: 96,
      priority: 'P1',
      status: 'Assigned',
      reported_by: 'IoT Drainage Sump Anomaly (SENS-FL-01)',
      affected_citizens: 42000,
      estimated_cost_inr: '₹8.4 Lakh',
      recommended_action: 'Dispatch high-velocity suction hydro-jetting truck and deploy two 150HP mobile dewatering pumps at 100 Feet Bypass Road.',
      cluster_count: 52,
      zone: 'Zone 14 - Velachery & Perungudi Lowlands',
      created_at: new Date(Date.now() - 8 * 3600000).toISOString(),
      updated_at: new Date(Date.now() - 1 * 3600000).toISOString(),
    },
    {
      id: 'ISS-CHE-103',
      title: 'Anna Nagar 2nd Avenue Potable Water Feeder Main Rupture',
      description: 'Sudden 1.8 bar pressure drop detected along CMWSSB underground supply line. Moisture acoustic signature indicates sub-surface pipe rupture leaking 18,000 L/hr.',
      category: 'Water',
      latitude: 13.0878,
      longitude: 80.2145,
      severity: 'HIGH',
      ai_score: 89,
      priority: 'P1',
      status: 'Investigating',
      reported_by: 'Acoustic Pipe Sensor W-204',
      affected_citizens: 16800,
      estimated_cost_inr: '₹3.9 Lakh',
      recommended_action: 'Isolate valve sector W-204 and dispatch trenchless acoustic ground radar repair unit.',
      cluster_count: 14,
      zone: 'Zone 8 - Anna Nagar & Kilpauk',
      created_at: new Date(Date.now() - 4 * 3600000).toISOString(),
      updated_at: new Date(Date.now() - 30 * 60000).toISOString(),
    },
    {
      id: 'ISS-CHE-104',
      title: 'OMR Rajiv Gandhi IT Expressway Adaptive Signal Desynchronization',
      description: 'Optical vehicle traffic sensors failed near Sholinganallur junction causing 40-minute corridor delays between TIDEL Park and Siruseri.',
      category: 'Traffic',
      latitude: 12.9010,
      longitude: 80.2279,
      severity: 'HIGH',
      ai_score: 86,
      priority: 'P2',
      status: 'Reported',
      reported_by: 'Traffic Flow Telemetry Radar (SENS-TRF-01)',
      affected_citizens: 68000,
      estimated_cost_inr: '₹65,000',
      recommended_action: 'Reboot edge PLC controller and implement emergency dynamic 120-sec northbound green corridor.',
      cluster_count: 36,
      zone: 'Zone 15 - Sholinganallur & OMR IT Corridor',
      created_at: new Date(Date.now() - 3 * 3600000).toISOString(),
      updated_at: new Date(Date.now() - 1 * 3600000).toISOString(),
    },
    {
      id: 'ISS-CHE-105',
      title: 'Kathipara Cloverleaf Flyover Structural Vibration & Joint Anomaly',
      description: 'Accelerometer on Pier 8 at Guindy junction recorded abnormal vibration frequency (4.6 mm/s²) following heavy multi-axle freight transit.',
      category: 'Road Damage',
      latitude: 13.0067,
      longitude: 80.2025,
      severity: 'CRITICAL',
      ai_score: 92,
      priority: 'P1',
      status: 'In Progress',
      reported_by: 'Structural Flyover Accelerometer (SENS-VIB-01)',
      affected_citizens: 85000,
      estimated_cost_inr: '₹7.8 Lakh',
      recommended_action: 'Perform urgent elastomeric expansion joint inspection and restrict oversized heavy vehicles to outer lane.',
      cluster_count: 11,
      zone: 'Zone 12 - Guindy & Alandur',
      created_at: new Date(Date.now() - 10 * 3600000).toISOString(),
      updated_at: new Date(Date.now() - 2 * 3600000).toISOString(),
    },
    {
      id: 'ISS-CHE-106',
      title: 'Marina Beach Promenade Solid Waste Compactor Overflow',
      description: 'Smart waste compactors overflowing along Kamarajar Salai tourist walkway due to weekend footfall surge. Risk of coastal littering.',
      category: 'Waste',
      latitude: 13.0500,
      longitude: 80.2824,
      severity: 'MEDIUM',
      ai_score: 68,
      priority: 'P3',
      status: 'Assigned',
      reported_by: 'Ultrasonic Bin Sensor (SENS-WST-01)',
      affected_citizens: 12500,
      estimated_cost_inr: '₹45,000',
      recommended_action: 'Reroute GCC Urbaser automated compactor truck #18 for expedited beach clearing.',
      cluster_count: 9,
      zone: 'Zone 9 - Mylapore & Marina Coastline',
      created_at: new Date(Date.now() - 16 * 3600000).toISOString(),
      updated_at: new Date(Date.now() - 4 * 3600000).toISOString(),
    },
    {
      id: 'ISS-CHE-107',
      title: 'Ennore / Manali Industrial Corridor Air Quality PM2.5 Surge',
      description: 'Stationary emissions monitor detected AQI spike to 218 (Very Unhealthy) due to thermal inversion and localized boiler emissions.',
      category: 'Other',
      latitude: 13.1986,
      longitude: 80.3245,
      severity: 'HIGH',
      ai_score: 84,
      priority: 'P2',
      status: 'Investigating',
      reported_by: 'TNPCB Air Monitoring Node',
      affected_citizens: 49000,
      estimated_cost_inr: '₹1.2 Lakh',
      recommended_action: 'Issue industrial containment advisory and deploy GCC mobile anti-smog water mist canons.',
      cluster_count: 15,
      zone: 'Zone 2 - Manali & Ennore Industrial Belt',
      created_at: new Date(Date.now() - 5 * 3600000).toISOString(),
      updated_at: new Date(Date.now() - 1 * 3600000).toISOString(),
    },
    {
      id: 'ISS-CHE-108',
      title: 'Mylapore Luz Church Road Smart LED Streetlight Blackout',
      description: '12 consecutive heritage smart lighting poles tripped due to subterranean cable insulation fault after cable digging.',
      category: 'Streetlight',
      latitude: 13.0335,
      longitude: 80.2642,
      severity: 'MEDIUM',
      ai_score: 54,
      priority: 'P3',
      status: 'In Progress',
      reported_by: 'Mylapore Resident Welfare Assoc.',
      affected_citizens: 6200,
      estimated_cost_inr: '₹35,000',
      recommended_action: 'TANGEDCO / PWD electrical unit to replace junction breaker B-12 and re-terminate waterproof lead.',
      cluster_count: 7,
      zone: 'Zone 9 - Mylapore & Triplicane',
      created_at: new Date(Date.now() - 20 * 3600000).toISOString(),
      updated_at: new Date(Date.now() - 5 * 3600000).toISOString(),
    },
    {
      id: 'ISS-CHE-109',
      title: 'Adyar River Basin Canal Sluice Gate Silt Deposition',
      description: 'Kotturpuram stormwater canal outflow into Adyar river choked by heavy mangrove debris and silt bank.',
      category: 'Drainage',
      latitude: 13.0135,
      longitude: 80.2410,
      severity: 'HIGH',
      ai_score: 81,
      priority: 'P2',
      status: 'Investigating',
      reported_by: 'Adyar Basin Bio-Sensor',
      affected_citizens: 22000,
      estimated_cost_inr: '₹4.5 Lakh',
      recommended_action: 'Deploy amphibious excavator for canal mouth dredging and desilting.',
      cluster_count: 13,
      zone: 'Zone 13 - Adyar & Kotturpuram',
      created_at: new Date(Date.now() - 9 * 3600000).toISOString(),
      updated_at: new Date(Date.now() - 3 * 3600000).toISOString(),
    },
    {
      id: 'ISS-CHE-110',
      title: 'Tambaram GST Road Highway Pothole Cluster near MEPZ',
      description: 'Severe surface degradation on NH-45 GST Road causing vehicle speed reduction from 70km/h to 15km/h.',
      category: 'Road Damage',
      latitude: 12.9249,
      longitude: 80.1472,
      severity: 'HIGH',
      ai_score: 79,
      priority: 'P2',
      status: 'In Progress',
      reported_by: 'Tambaram Municipal Traffic Police',
      affected_citizens: 58000,
      estimated_cost_inr: '₹3.8 Lakh',
      recommended_action: 'Deploy high-speed mechanical paver for overnight milling and micro-surfacing.',
      cluster_count: 24,
      zone: 'Tambaram City Corporation (GST Highway)',
      created_at: new Date(Date.now() - 11 * 3600000).toISOString(),
      updated_at: new Date(Date.now() - 2 * 3600000).toISOString(),
    }
  ];

  const sensors: Sensor[] = [
    {
      id: 'SENS-FL-01',
      name: 'Velachery Lake Stormwater Culvert D-14',
      sensor_type: 'Drainage Level',
      location: '100 Feet Bypass Road, Velachery',
      zone: 'Zone 14 - Velachery',
      latitude: 12.9815,
      longitude: 80.2180,
      value: 88.5,
      unit: '% Full',
      status: 'CRITICAL',
      normal_min: 10,
      normal_max: 65,
      last_updated: new Date().toISOString(),
    },
    {
      id: 'SENS-WP-01',
      name: 'Anna Nagar 2nd Avenue CMWSSB Acoustic Flow',
      sensor_type: 'Water Pressure',
      location: 'Roundtana Feeder Line W-204',
      zone: 'Zone 8 - Anna Nagar',
      latitude: 13.0878,
      longitude: 80.2145,
      value: 1.8,
      unit: 'bar',
      status: 'ANOMALY',
      normal_min: 3.2,
      normal_max: 4.8,
      last_updated: new Date().toISOString(),
    },
    {
      id: 'SENS-AQI-01',
      name: 'Ennore Industrial Air Quality Continuous Station',
      sensor_type: 'Air Quality',
      location: 'Manali Express Highway',
      zone: 'Zone 2 - Manali',
      latitude: 13.1986,
      longitude: 80.3245,
      value: 218,
      unit: 'AQI',
      status: 'CRITICAL',
      normal_min: 0,
      normal_max: 100,
      last_updated: new Date().toISOString(),
    },
    {
      id: 'SENS-TRF-01',
      name: 'OMR Sholinganallur Junction Radar Counter',
      sensor_type: 'Traffic Flow',
      location: 'Rajiv Gandhi Salai KM 12.4',
      zone: 'Zone 15 - Sholinganallur',
      latitude: 12.9010,
      longitude: 80.2279,
      value: 112,
      unit: 'Veh/Min',
      status: 'WARNING',
      normal_min: 20,
      normal_max: 75,
      last_updated: new Date().toISOString(),
    },
    {
      id: 'SENS-WST-01',
      name: 'Marina Beach Kamarajar Salai Smart Compactor',
      sensor_type: 'Waste Bin Fill',
      location: 'Near Gandhi Statue Promenade',
      zone: 'Zone 9 - Mylapore',
      latitude: 13.0500,
      longitude: 80.2824,
      value: 94,
      unit: '% Volume',
      status: 'CRITICAL',
      normal_min: 0,
      normal_max: 75,
      last_updated: new Date().toISOString(),
    },
    {
      id: 'SENS-VIB-01',
      name: 'Kathipara Cloverleaf Flyover Pier 8 Accelerometer',
      sensor_type: 'Road Vibration',
      location: 'Guindy Junction South Span',
      zone: 'Zone 12 - Guindy',
      latitude: 13.0067,
      longitude: 80.2025,
      value: 4.6,
      unit: 'mm/s²',
      status: 'WARNING',
      normal_min: 0.5,
      normal_max: 3.5,
      last_updated: new Date().toISOString(),
    },
    {
      id: 'SENS-FL-02',
      name: 'Adyar River Kotturpuram Sluice Gate Level',
      sensor_type: 'Drainage Level',
      location: 'Kotturpuram Bridge Outflow',
      zone: 'Zone 13 - Adyar',
      latitude: 13.0135,
      longitude: 80.2410,
      value: 72.0,
      unit: '% Full',
      status: 'WARNING',
      normal_min: 10,
      normal_max: 65,
      last_updated: new Date().toISOString(),
    },
    {
      id: 'SENS-AQI-02',
      name: 'Guindy National Park Clean Air Benchmark',
      sensor_type: 'Air Quality',
      location: 'Sardar Patel Road',
      zone: 'Zone 13 - Guindy',
      latitude: 13.0060,
      longitude: 80.2205,
      value: 44,
      unit: 'AQI',
      status: 'NORMAL',
      normal_min: 0,
      normal_max: 80,
      last_updated: new Date().toISOString(),
    },
    {
      id: 'SENS-WP-02',
      name: 'Kilpauk Water Works Primary Pumping Header',
      sensor_type: 'Water Pressure',
      location: 'Kilpauk Pumping Station',
      zone: 'Zone 8 - Kilpauk',
      latitude: 13.0784,
      longitude: 80.2420,
      value: 4.4,
      unit: 'bar',
      status: 'NORMAL',
      normal_min: 3.5,
      normal_max: 5.0,
      last_updated: new Date().toISOString(),
    },
    {
      id: 'SENS-TRF-02',
      name: 'Tambaram Sanatorium GST Road Flow Sensor',
      sensor_type: 'Traffic Flow',
      location: 'NH-45 KM 24.1',
      zone: 'Tambaram Corporation',
      latitude: 12.9249,
      longitude: 80.1472,
      value: 98,
      unit: 'Veh/Min',
      status: 'WARNING',
      normal_min: 20,
      normal_max: 75,
      last_updated: new Date().toISOString(),
    }
  ];

  const predictions: Prediction[] = [
    {
      id: 'PRED-001',
      issue_id: 'ISS-CHE-102',
      title: 'Monsoonal Flash Inundation & Stormwater Backsurge',
      prediction_type: 'Flood Risk',
      probability: 88,
      risk_level: 'HIGH',
      predicted_time: 'Within 4 hours',
      affected_zone: 'Zone 14 - Velachery & Madipakkam Lowlands (Pop. 42,000)',
      recommendation: 'Mobilize emergency suction dewatering pump unit to Velachery Culvert D-14 intake immediately.',
      reason: 'Forecasted rainfall (38mm/hr) combined with 88.5% drainage fill and historical low-elevation topography.',
      ai_confidence: 94,
      created_at: new Date().toISOString(),
    },
    {
      id: 'PRED-002',
      issue_id: 'ISS-CHE-101',
      title: 'Structural Road Base Failure & Pavement Shear',
      prediction_type: 'Road Failure',
      probability: 86,
      risk_level: 'HIGH',
      predicted_time: 'Next 14 days',
      affected_zone: 'Zone 10 - T. Nagar Commercial Arterial',
      recommendation: 'Schedule priority mill-and-overlay resurfacing along Usman Road before monsoonal saturation.',
      reason: 'Heavy bus axle loads + 28 clustered pothole reports + sub-base water seepage.',
      ai_confidence: 91,
      created_at: new Date().toISOString(),
    },
    {
      id: 'PRED-003',
      issue_id: 'ISS-CHE-103',
      title: 'Underground Potable Water Main Rupture',
      prediction_type: 'Water Leakage',
      probability: 93,
      risk_level: 'CRITICAL',
      predicted_time: 'Imminent (1-2 hours)',
      affected_zone: 'Zone 8 - Anna Nagar & Kilpauk Supply Grid',
      recommendation: 'Isolate upstream sluice valve W-204 and dispatch ground-penetrating acoustic sensor team.',
      reason: 'Persistent pressure drop (1.8 bar vs 4.2 bar baseline) with zero increase in terminal flow meters.',
      ai_confidence: 95,
      created_at: new Date().toISOString(),
    },
    {
      id: 'PRED-004',
      issue_id: 'ISS-CHE-104',
      title: 'OMR Sholinganallur Corridor Gridlock Escalation',
      prediction_type: 'Traffic Gridlock',
      probability: 79,
      risk_level: 'HIGH',
      predicted_time: 'Evening Peak (17:30 - 20:30)',
      affected_zone: 'Zone 15 - OMR IT Corridor',
      recommendation: 'Execute dynamic green phase timing (120s northbound) and broadcast citizen detour alerts.',
      reason: 'Sensor count 112 veh/min exceeding road capacity by 49%.',
      ai_confidence: 88,
      created_at: new Date().toISOString(),
    },
    {
      id: 'PRED-005',
      issue_id: 'ISS-CHE-106',
      title: 'Marina Beach Weekend Tourist Waste Overflow',
      prediction_type: 'Waste Overflow',
      probability: 82,
      risk_level: 'MEDIUM',
      predicted_time: 'Next 6 hours',
      affected_zone: 'Zone 9 - Marina Beach Coastal Ward',
      recommendation: 'Trigger automated sanitation routing dispatch for emergency clearance.',
      reason: 'Smart bin fill at 94% with high tourist footfall index.',
      ai_confidence: 92,
      created_at: new Date().toISOString(),
    }
  ];

  const simulations: SimulationResult[] = [
    {
      id: 'SIM-001',
      scenario: 'Chennai Monsoonal Resilience & Stormwater Drainage Upgrade',
      parameters: {
        drainageImprovement: 75,
        rainfall: 65,
        trafficOptimization: 60,
        infrastructureInvestment: 70,
      },
      before_metrics: {
        floodRisk: 84,
        trafficCongestion: 72,
        commuteTime: 48,
        drainageCapacity: 58,
        aqi: 155,
        emergencyResponseTime: 21.0,
      },
      after_metrics: {
        floodRisk: 28,
        trafficCongestion: 36,
        commuteTime: 29,
        drainageCapacity: 89,
        aqi: 108,
        emergencyResponseTime: 11.5,
      },
      impact: {
        floodReduction: 66,
        trafficReduction: 50,
        responseImprovement: 45,
        commuteSavedMin: 19,
        economicSavingLakhs: 24.8,
      },
      created_at: new Date(Date.now() - 3600000).toISOString(),
    }
  ];

  const citizen_reports: CitizenReport[] = [
    {
      id: 'CR-801',
      user_id: 'usr-cit-01',
      user_name: 'Karthik Subramanian',
      issue_type: 'Road Damage',
      location: 'T. Nagar Usman Road, near Ranganathan Street Junction',
      latitude: 13.0418,
      longitude: 80.2337,
      description: 'Deep pothole crater opened up in the main lane causing traffic deadlock and bike skidding hazard.',
      status: 'Merged',
      ai_classification: 'Deep Asphalt Crater / Structural Pothole',
      ai_confidence: 96,
      severity: 'CRITICAL',
      priority: 'P1',
      created_at: new Date(Date.now() - 14 * 3600000).toISOString(),
    },
    {
      id: 'CR-802',
      user_id: 'usr-cit-01',
      user_name: 'Karthik Subramanian',
      issue_type: 'Drainage',
      location: 'Velachery 100 Feet Road, near MRTS Culvert D-14',
      latitude: 12.9815,
      longitude: 80.2180,
      description: 'Water stagnating up to knee height near culvert. Plastic bottles choking the inlet grill.',
      status: 'Merged',
      ai_classification: 'Stormwater Culvert Blockage',
      ai_confidence: 95,
      severity: 'CRITICAL',
      priority: 'P1',
      created_at: new Date(Date.now() - 8 * 3600000).toISOString(),
    }
  ];

  const alerts: Alert[] = [
    {
      id: 'ALT-101',
      type: 'CRITICAL',
      title: 'Velachery Sump Level Critical (88.5%)',
      message: 'Culvert D-14 hydrostatic level reached 88.5%. Monsoonal forecast elevates flood probability to 88%.',
      zone: 'Zone 14 - Velachery',
      source: 'AI Prediction',
      status: 'ACTIVE',
      created_at: new Date(Date.now() - 25 * 60000).toISOString(),
    },
    {
      id: 'ALT-102',
      type: 'CRITICAL',
      title: 'Anna Nagar Water Feeder Pressure Drop',
      message: 'Sudden pressure drop of 1.8 bar detected in Anna Nagar 2nd Avenue feeder line. AI risk index: 93% pipe breach.',
      zone: 'Zone 8 - Anna Nagar',
      source: 'IoT Sensor',
      status: 'ACTIVE',
      created_at: new Date(Date.now() - 45 * 60000).toISOString(),
    },
    {
      id: 'ALT-103',
      type: 'HIGH',
      title: 'Citizen Report Cluster in T. Nagar',
      message: '28 citizen reports merged into 1 verified P1 incident along Usman Road commercial corridor.',
      zone: 'Zone 10 - T. Nagar',
      source: 'Citizen Fusion',
      status: 'ACTIVE',
      created_at: new Date(Date.now() - 90 * 60000).toISOString(),
    },
    {
      id: 'ALT-104',
      type: 'HIGH',
      title: 'OMR Traffic Flow Congestion Spike',
      message: 'Sholinganallur junction vehicle radar detected 112 veh/min with 40-minute commute delay.',
      zone: 'Zone 15 - Sholinganallur',
      source: 'IoT Sensor',
      status: 'ACTIVE',
      created_at: new Date(Date.now() - 110 * 60000).toISOString(),
    }
  ];

  return {
    users,
    issues,
    sensors,
    predictions,
    simulations,
    citizen_reports,
    alerts,
    system_metrics: {
      city_health_score: 87,
      infrastructure_health: 91,
      active_issues: 37,
      active_sensors: 12842,
      critical_alerts: 4,
      ai_predictions_count: 128,
      last_computed: new Date().toISOString(),
    }
  };
}

class DatabaseManager {
  private data: DatabaseSchema;

  constructor() {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(raw);
      } catch {
        this.data = getInitialSeedData();
        this.save();
      }
    } else {
      this.data = getInitialSeedData();
      this.save();
    }
  }

  public save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Error saving database:', e);
    }
  }

  public resetToSeed() {
    this.data = getInitialSeedData();
    this.save();
    return this.data;
  }

  // Users
  public getUsers() { return this.data.users; }
  public getUserById(id: string) { return this.data.users.find(u => u.id === id); }
  public getUserByEmail(email: string) { return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase()); }
  public createUser(user: User) {
    this.data.users.push(user);
    this.save();
    return user;
  }

  // Issues
  public getIssues() { return this.data.issues; }
  public getIssueById(id: string) { return this.data.issues.find(i => i.id === id); }
  public createIssue(issue: CivicIssue) {
    this.data.issues.unshift(issue);
    this.recomputeMetrics();
    this.save();
    return issue;
  }
  public updateIssue(id: string, updates: Partial<CivicIssue>) {
    const idx = this.data.issues.findIndex(i => i.id === id);
    if (idx !== -1) {
      this.data.issues[idx] = {
        ...this.data.issues[idx],
        ...updates,
        updated_at: new Date().toISOString()
      };
      this.recomputeMetrics();
      this.save();
      return this.data.issues[idx];
    }
    return null;
  }
  public deleteIssue(id: string) {
    this.data.issues = this.data.issues.filter(i => i.id !== id);
    this.recomputeMetrics();
    this.save();
    return true;
  }

  // Sensors
  public getSensors() { return this.data.sensors; }
  public getSensorById(id: string) { return this.data.sensors.find(s => s.id === id); }
  public updateSensor(id: string, updates: Partial<Sensor>) {
    const idx = this.data.sensors.findIndex(s => s.id === id);
    if (idx !== -1) {
      this.data.sensors[idx] = {
        ...this.data.sensors[idx],
        ...updates,
        last_updated: new Date().toISOString()
      };
      this.save();
      return this.data.sensors[idx];
    }
    return null;
  }
  public createSensor(sensor: Sensor) {
    this.data.sensors.push(sensor);
    this.save();
    return sensor;
  }

  // Predictions
  public getPredictions() { return this.data.predictions; }
  public createPrediction(pred: Prediction) {
    this.data.predictions.unshift(pred);
    this.recomputeMetrics();
    this.save();
    return pred;
  }

  // Simulations
  public getSimulations() { return this.data.simulations; }
  public createSimulation(sim: SimulationResult) {
    this.data.simulations.unshift(sim);
    this.save();
    return sim;
  }

  // Citizen Reports
  public getCitizenReports() { return this.data.citizen_reports; }
  public createCitizenReport(report: CitizenReport) {
    this.data.citizen_reports.unshift(report);
    this.save();
    return report;
  }

  // Alerts
  public getAlerts() { return this.data.alerts; }
  public createAlert(alert: Alert) {
    this.data.alerts.unshift(alert);
    this.recomputeMetrics();
    this.save();
    return alert;
  }
  public updateAlert(id: string, updates: Partial<Alert>) {
    const idx = this.data.alerts.findIndex(a => a.id === id);
    if (idx !== -1) {
      this.data.alerts[idx] = { ...this.data.alerts[idx], ...updates };
      this.recomputeMetrics();
      this.save();
      return this.data.alerts[idx];
    }
    return null;
  }

  public getSystemMetrics() {
    this.recomputeMetrics();
    return this.data.system_metrics;
  }

  private recomputeMetrics() {
    const unresolvedIssues = this.data.issues.filter(i => i.status !== 'Resolved');
    const criticalIssues = unresolvedIssues.filter(i => i.severity === 'CRITICAL').length;
    const highIssues = unresolvedIssues.filter(i => i.severity === 'HIGH').length;
    const activeAlerts = this.data.alerts.filter(a => a.status === 'ACTIVE').length;

    // Calculate city health score (out of 100)
    let health = 100 - (criticalIssues * 4) - (highIssues * 2) - (activeAlerts * 1.5);
    health = Math.max(45, Math.min(98, Math.round(health)));

    // Infrastructure health
    let infra = 95 - (criticalIssues * 2.5) - (highIssues * 1.2);
    infra = Math.max(50, Math.min(99, Math.round(infra)));

    this.data.system_metrics = {
      city_health_score: health,
      infrastructure_health: infra,
      active_issues: unresolvedIssues.length,
      active_sensors: 12842 + (this.data.sensors.length - 10),
      critical_alerts: activeAlerts,
      ai_predictions_count: this.data.predictions.length + 123,
      last_computed: new Date().toISOString(),
    };
  }
}

export const db = new DatabaseManager();
