export interface User {
  id: string;
  name: string;
  email: string;
  role: 'Citizen' | 'Authority' | 'Administrator';
  department?: string;
  subRole?: 'higher_authority' | 'pwd_civic' | 'pwd_electric' | 'peoples' | 'admin';
  avatarTag?: string;
}

export interface CivicIssue {
  id: string;
  title: string;
  description: string;
  category: 'Road Damage' | 'Drainage' | 'Waste' | 'Traffic' | 'Streetlight' | 'Water' | 'Other';
  latitude: number;
  longitude: number;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  ai_score: number; // 0 - 100
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  status: 'Reported' | 'Investigating' | 'Assigned' | 'In Progress' | 'Resolved';
  reported_by: string;
  affected_citizens: number;
  estimated_cost_inr: string;
  recommended_action: string;
  cluster_count: number;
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
  probability: number;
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
  type: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'WARNING' | 'INFO';
  title: string;
  message: string;
  zone: string;
  domain?: string;
  related_issue_id?: string;
  source: 'AI Prediction' | 'IoT Sensor' | 'Citizen Fusion' | 'System';
  status: 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED';
  created_at: string;
}

export interface SystemMetrics {
  city_health_score: number;
  infrastructure_health: number;
  active_issues: number;
  active_sensors: number;
  critical_alerts: number;
  ai_predictions_count: number;
  last_computed: string;
}
