import { User, CivicIssue, Sensor, Prediction, SimulationResult, CitizenReport, Alert, SystemMetrics } from '../types';

const API_BASE = '/api';

function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('civictwin_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const api = {
  // Auth
  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Login failed');
    }
    const data = await res.json();
    localStorage.setItem('civictwin_token', data.token);
    return data;
  },

  async register(params: { name: string; email: string; password: string; role?: string; department?: string }): Promise<{ token: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Registration failed');
    }
    const data = await res.json();
    localStorage.setItem('civictwin_token', data.token);
    return data;
  },

  async demoLogin(role: 'Authority' | 'Citizen' | 'Administrator' = 'Authority'): Promise<{ token: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/demo-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    if (!res.ok) throw new Error('Demo login failed');
    const data = await res.json();
    localStorage.setItem('civictwin_token', data.token);
    return data;
  },

  async getMe(): Promise<User | null> {
    const token = localStorage.getItem('civictwin_token');
    if (!token) return null;
    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: getAuthHeader(),
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data.user;
    } catch {
      return null;
    }
  },

  logout() {
    localStorage.removeItem('civictwin_token');
  },

  // Issues
  async getIssues(params?: { category?: string; severity?: string; status?: string; search?: string }): Promise<CivicIssue[]> {
    const searchParams = new URLSearchParams();
    if (params?.category) searchParams.set('category', params.category);
    if (params?.severity) searchParams.set('severity', params.severity);
    if (params?.status) searchParams.set('status', params.status);
    if (params?.search) searchParams.set('search', params.search);

    const url = `${API_BASE}/issues${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
    const res = await fetch(url, { headers: getAuthHeader() });
    if (!res.ok) throw new Error('Failed to load issues');
    const data = await res.json();
    return data.issues;
  },

  async createIssue(issueData: Partial<CivicIssue>): Promise<{ issue: CivicIssue; riskBreakdown: any }> {
    const res = await fetch(`${API_BASE}/issues`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(issueData),
    });
    if (!res.ok) throw new Error('Failed to create issue');
    return res.json();
  },

  async updateIssue(id: string, updates: Partial<CivicIssue>): Promise<CivicIssue> {
    const res = await fetch(`${API_BASE}/issues/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Failed to update issue');
    const data = await res.json();
    return data.issue;
  },

  async updateIssueStatus(id: string, status: CivicIssue['status']): Promise<CivicIssue> {
    return this.updateIssue(id, { status });
  },

  async deleteIssue(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/issues/${id}`, {
      method: 'DELETE',
      headers: getAuthHeader(),
    });
    return res.ok;
  },

  // Sensors
  async getSensors(): Promise<Sensor[]> {
    const res = await fetch(`${API_BASE}/sensors`, { headers: getAuthHeader() });
    if (!res.ok) throw new Error('Failed to load sensors');
    const data = await res.json();
    return data.sensors;
  },

  async triggerSensorSpike(type: 'water_leak' | 'flood_surge' | 'traffic_gridlock' | 'air_pollution') {
    const res = await fetch(`${API_BASE}/sensors/spike`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ type }),
    });
    return res.json();
  },

  async triggerSensorAnomaly(type: string) {
    let mappedType: 'water_leak' | 'flood_surge' | 'traffic_gridlock' | 'air_pollution' = 'flood_surge';
    if (type === 'drainage') mappedType = 'flood_surge';
    else if (type === 'water') mappedType = 'water_leak';
    else if (type === 'traffic') mappedType = 'traffic_gridlock';
    else if (type === 'aqi') mappedType = 'air_pollution';

    return this.triggerSensorSpike(mappedType);
  },

  // Predictions
  async getPredictions(): Promise<Prediction[]> {
    const res = await fetch(`${API_BASE}/predictions`, { headers: getAuthHeader() });
    if (!res.ok) throw new Error('Failed to load predictions');
    const data = await res.json();
    return data.predictions;
  },

  async analyzePredictions(): Promise<Prediction[]> {
    const res = await fetch(`${API_BASE}/predictions/analyze`, {
      method: 'POST',
      headers: getAuthHeader(),
    });
    if (!res.ok) throw new Error('Failed to analyze predictions');
    const data = await res.json();
    return data.predictions;
  },

  // Simulation
  async runSimulation(params: {
    drainageImprovement: number;
    rainfall: number;
    trafficOptimization: number;
    infrastructureInvestment: number;
    scenarioName?: string;
  }): Promise<SimulationResult> {
    const res = await fetch(`${API_BASE}/simulation/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error('Simulation failed');
    return res.json();
  },

  async getSimulationHistory(): Promise<SimulationResult[]> {
    const res = await fetch(`${API_BASE}/simulation/history`, { headers: getAuthHeader() });
    if (!res.ok) throw new Error('Failed to load simulation history');
    const data = await res.json();
    return data.simulations;
  },

  // Citizen Reports
  async suggestCategory(params: {
    description: string;
    problem_statement?: string;
    location?: string;
  }): Promise<{
    success: boolean;
    suggestedCategory: 'Road Damage' | 'Streetlight' | 'Drainage' | 'Water' | 'Waste' | 'Traffic';
    confidence: number;
    reasoning: string;
    subType?: string;
    detectedKeywords: string[];
    suggestedSeverity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
    urgencyScore: number;
    urgencyLevel: 'Low' | 'Medium' | 'High' | 'Critical';
    urgencyReasoning: string;
    urgencyFactors: string[];
    source: string;
  }> {
    const res = await fetch(`${API_BASE}/citizen-reports/suggest-category`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error('Failed to suggest category');
    return res.json();
  },

  async submitCitizenReport(data: {
    user_id?: string;
    user_name?: string;
    title?: string;
    problem_statement?: string;
    issue_type: string;
    location: string;
    description: string;
    latitude?: number;
    longitude?: number;
    image?: string;
  }) {
    const res = await fetch(`${API_BASE}/citizen-reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to submit citizen report');
    return res.json();
  },

  async getCitizenReports(): Promise<CitizenReport[]> {
    const res = await fetch(`${API_BASE}/citizen-reports`, { headers: getAuthHeader() });
    if (!res.ok) throw new Error('Failed to load citizen reports');
    const data = await res.json();
    return data.reports;
  },

  // Alerts
  async getAlerts(): Promise<Alert[]> {
    const res = await fetch(`${API_BASE}/alerts`, { headers: getAuthHeader() });
    if (!res.ok) throw new Error('Failed to load alerts');
    const data = await res.json();
    return data.alerts;
  },

  async acknowledgeAlert(id: string): Promise<Alert> {
    const res = await fetch(`${API_BASE}/alerts/${id}/read`, {
      method: 'PUT',
      headers: getAuthHeader(),
    });
    const data = await res.json();
    return data.alert;
  },

  // Analytics Overview & Metrics
  async getAnalyticsOverview() {
    const res = await fetch(`${API_BASE}/analytics/overview`, { headers: getAuthHeader() });
    return res.json();
  },

  async getMetrics(): Promise<SystemMetrics> {
    try {
      const overview = await this.getAnalyticsOverview();
      return overview.metrics || {
        city_health_score: 87,
        active_issues: 37,
        active_sensors: 12842,
        critical_alerts: 4,
        infrastructure_health: 91,
        ai_predictions_count: 128,
        last_computed: new Date().toISOString(),
      };
    } catch {
      return {
        city_health_score: 87,
        active_issues: 37,
        active_sensors: 12842,
        critical_alerts: 4,
        infrastructure_health: 91,
        ai_predictions_count: 128,
        last_computed: new Date().toISOString(),
      };
    }
  },

  async getInfrastructureAnalytics() {
    const res = await fetch(`${API_BASE}/analytics/infrastructure`, { headers: getAuthHeader() });
    return res.json();
  },

  // Server-Sent Events Real-time Stream
  connectStream(
    onSensorUpdate: (sensors: Sensor[]) => void,
    onAlert: (alert: Alert) => void
  ): EventSource {
    const eventSource = new EventSource(`${API_BASE}/stream`);

    eventSource.addEventListener('sensor_update', (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.sensors) onSensorUpdate(data.sensors);
      } catch (err) {
        console.error('Error parsing SSE sensor_update:', err);
      }
    });

    eventSource.addEventListener('alert', (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.alert) onAlert(data.alert);
      } catch (err) {
        console.error('Error parsing SSE alert:', err);
      }
    });

    return eventSource;
  },

  // Admin DB Reset
  async resetDatabase() {
    const res = await fetch(`${API_BASE}/admin/reset-db`, {
      method: 'POST',
      headers: getAuthHeader(),
    });
    return res.json();
  },

  // AI Assistant for Chennai Digital Twin
  async askAiAssistant(params: {
    message: string;
    context?: { zone?: string; issueId?: string; category?: string; state?: string };
    conversationHistory?: Array<{ role: 'user' | 'model'; text: string }>;
  }): Promise<{
    reply: string;
    suggestedActions?: Array<{
      label: string;
      actionType: 'FLY_TO_COORDS' | 'SELECT_ISSUE' | 'TRIGGER_ANOMALY' | 'FILTER_CATEGORY';
      payload: any;
    }>;
    suggestedPrompts?: string[];
  }> {
    const res = await fetch(`${API_BASE}/ai/assistant`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader(),
      },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'AI Assistant error' }));
      throw new Error(err.error || 'Failed to query AI Assistant');
    }
    return res.json();
  }
};
