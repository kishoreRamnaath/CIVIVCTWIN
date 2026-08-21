import React, { useState, useEffect, useCallback } from 'react';
import { User, CivicIssue, Sensor, Prediction, SystemMetrics, Alert, CitizenReport } from './types';
import { api } from './lib/api';
import { BootSequence } from './components/BootSequence';
import { Navbar } from './components/Navbar';
import { CommandCenter } from './components/CommandCenter';
import { ElectricDepartmentView } from './components/ElectricDepartmentView';
import { CivicDepartmentView } from './components/CivicDepartmentView';
import { CitySimulator } from './components/CitySimulator';
import { CitizenPortal } from './components/CitizenPortal';
import { AnalyticsView } from './components/AnalyticsView';
import { AdminPortal } from './components/AdminPortal';
import { AlertsDrawer } from './components/AlertsDrawer';
import { SystemArchitectureModal } from './components/SystemArchitectureModal';
import { PortalLoginPage } from './components/PortalLoginPage';

export const App: React.FC = () => {
  const [bootCompleted, setBootCompleted] = useState<boolean>(() => {
    return sessionStorage.getItem('civictwin_booted') === 'true';
  });

  // Login First: Initialize currentUser from sessionStorage or null (so Login is visible FIRST)
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = sessionStorage.getItem('civictwin_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState<'command-center' | 'simulator' | 'citizen-portal' | 'analytics' | 'admin'>('command-center');
  const [issues, setIssues] = useState<CivicIssue[]>([]);
  const [sensors, setSensors] = useState<Sensor[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [metrics, setMetrics] = useState<SystemMetrics>({
    city_health_score: 87,
    active_issues: 37,
    active_sensors: 12842,
    critical_alerts: 4,
    infrastructure_health: 91,
    ai_predictions_count: 128,
    last_computed: new Date().toISOString(),
  });
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [citizenReports, setCitizenReports] = useState<CitizenReport[]>([]);
  
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);
  const [isArchitectureOpen, setIsArchitectureOpen] = useState(false);
  const [liveTelemetryActive, setLiveTelemetryActive] = useState(true);

  // Fetch all initial dataset
  const fetchData = useCallback(async () => {
    try {
      const [
        issuesRes,
        sensorsRes,
        predictionsRes,
        metricsRes,
        alertsRes,
        reportsRes,
      ] = await Promise.all([
        api.getIssues(),
        api.getSensors(),
        api.getPredictions(),
        api.getMetrics(),
        api.getAlerts(),
        api.getCitizenReports(),
      ]);

      setIssues(issuesRes);
      setSensors(sensorsRes);
      setPredictions(predictionsRes);
      setMetrics(metricsRes);
      setAlerts(alertsRes);
      setCitizenReports(reportsRes);
    } catch (err) {
      console.error('Error fetching CivicTwin dataset:', err);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Real-Time Server-Sent Events (SSE) listener
  useEffect(() => {
    let eventSource: EventSource | null = null;
    try {
      eventSource = api.connectStream(
        (updatedSensors) => {
          setSensors(updatedSensors);
          setLiveTelemetryActive(true);
        },
        (newAlert) => {
          setAlerts((prev) => [newAlert, ...prev]);
        }
      );
    } catch (err) {
      console.warn('SSE stream unavailable:', err);
    }

    return () => {
      if (eventSource) eventSource.close();
    };
  }, []);

  const handleBootComplete = () => {
    setBootCompleted(true);
    sessionStorage.setItem('civictwin_booted', 'true');
  };

  const handleUpdateIssueStatus = async (id: string, newStatus: CivicIssue['status']) => {
    try {
      const updated = await api.updateIssueStatus(id, newStatus);
      setIssues((prev) => prev.map((i) => (i.id === id ? updated : i)));
    } catch (err) {
      console.error(err);
    }
  };

  const handleRunAiPrediction = async () => {
    try {
      const preds = await api.getPredictions();
      setPredictions(preds);
      const newMetrics = await api.getMetrics();
      setMetrics(newMetrics);
    } catch (err) {
      console.error(err);
    }
  };

  const handleLoginFromPortal = (user: User) => {
    setCurrentUser(user);
    try {
      sessionStorage.setItem('civictwin_user', JSON.stringify(user));
    } catch (e) {
      console.error(e);
    }

    // Role-based contextual landing tab
    if (user.subRole === 'peoples' || user.role === 'Citizen') {
      setActiveTab('citizen-portal');
    } else if (user.subRole === 'pwd_electric') {
      setActiveTab('command-center');
    } else if (user.subRole === 'pwd_civic') {
      setActiveTab('command-center');
    } else if (user.subRole === 'higher_authority') {
      setActiveTab('command-center');
    } else {
      setActiveTab('command-center');
    }
  };

  const handleLogout = () => {
    try {
      sessionStorage.removeItem('civictwin_user');
    } catch (e) {
      console.error(e);
    }
    setCurrentUser(null);
  };

  // 1. Initial System Boot Sequence
  if (!bootCompleted) {
    return <BootSequence onComplete={handleBootComplete} />;
  }

  // 2. Authentication First: If no user is logged in, show PortalLoginPage first!
  if (!currentUser) {
    return (
      <PortalLoginPage
        onLoginSuccess={handleLoginFromPortal}
      />
    );
  }

  // 3. Authenticated Platform Canvas
  return (
    <div className="min-h-screen bg-[#05090f] text-[#f2f5fa] font-sans flex flex-col selection:bg-cyan-500 selection:text-slate-950">
      {/* Background ambient radial lighting */}
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_top_right,rgba(255,122,61,0.06),transparent_50%),radial-gradient(ellipse_at_bottom_left,rgba(58,160,255,0.06),transparent_50%)]" />

      {/* Top Command Center Header */}
      <Navbar
        user={currentUser}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activeAlerts={alerts}
        onOpenAlerts={() => setIsAlertsOpen(true)}
        onOpenArchitecture={() => setIsArchitectureOpen(true)}
        onOpenPortal={handleLogout}
        onLogout={handleLogout}
        liveTelemetryActive={liveTelemetryActive}
      />

      {/* Main Tab Content Canvas with Role-Based Components */}
      <main className="flex-1 max-w-[1720px] w-full mx-auto p-4 lg:p-6 relative z-10">
        {/* Command Center / Department Specific View */}
        {activeTab === 'command-center' && (
          <>
            {currentUser.subRole === 'pwd_electric' ? (
              <ElectricDepartmentView
                user={currentUser}
                issues={issues}
                sensors={sensors}
                alerts={alerts}
                citizenReports={citizenReports}
                onUpdateIssueStatus={handleUpdateIssueStatus}
                onNavigateToCitizenReports={() => setActiveTab('citizen-portal')}
              />
            ) : currentUser.subRole === 'pwd_civic' ? (
              <CivicDepartmentView
                user={currentUser}
                issues={issues}
                sensors={sensors}
                alerts={alerts}
                citizenReports={citizenReports}
                onUpdateIssueStatus={handleUpdateIssueStatus}
                onNavigateToCitizenReports={() => setActiveTab('citizen-portal')}
              />
            ) : (
              /* Higher Authority & Admin: Full Digital Twin Command Center with ALL controls */
              <CommandCenter
                issues={issues}
                sensors={sensors}
                predictions={predictions}
                metrics={metrics}
                alerts={alerts}
                onUpdateIssueStatus={handleUpdateIssueStatus}
                onRunAiPrediction={handleRunAiPrediction}
                onNavigateToSimulator={() => setActiveTab('simulator')}
                onNavigateToCitizen={() => setActiveTab('citizen-portal')}
              />
            )}
          </>
        )}

        {/* City Simulation Engine (Available to Higher Authority & Electrical Grid) */}
        {activeTab === 'simulator' && (
          <CitySimulator
            onSimulationExecuted={() => {
              fetchData();
            }}
          />
        )}

        {/* Citizen Portal (Heading: Citizen Report, strict upload fields & history of other reports) */}
        {activeTab === 'citizen-portal' && (
          <CitizenPortal
            reports={citizenReports}
            currentUser={currentUser}
            onReportSubmitted={() => {
              fetchData();
            }}
            onNavigateToCommandCenter={() => setActiveTab('command-center')}
          />
        )}

        {/* Analytics View */}
        {activeTab === 'analytics' && <AnalyticsView />}

        {/* Admin Control Portal (Only for Higher Authority) */}
        {activeTab === 'admin' && (
          <AdminPortal
            onRefreshData={fetchData}
          />
        )}
      </main>

      {/* Drawers and Modals */}
      <AlertsDrawer
        isOpen={isAlertsOpen}
        onClose={() => setIsAlertsOpen(false)}
        alerts={alerts}
        onRefreshAlerts={fetchData}
        onSelectIssueId={() => {
          setActiveTab('command-center');
        }}
      />

      <SystemArchitectureModal
        isOpen={isArchitectureOpen}
        onClose={() => setIsArchitectureOpen(false)}
      />
    </div>
  );
};

export default App;
