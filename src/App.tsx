import React, { useState, useEffect, useCallback } from 'react';
import { User, CivicIssue, Sensor, Prediction, SystemMetrics, Alert, CitizenReport } from './types';
import { api } from './lib/api';
import { auth } from './lib/firebase';
import { signOut, onAuthStateChanged } from 'firebase/auth';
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

  const [activeTab, setActiveTab] = useState<'command-center' | 'simulator' | 'citizen-portal' | 'analytics' | 'admin'>(() => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.replace('#', '');
      if (hash === 'admin' || hash === 'citizen-portal' || hash === 'command-center' || hash === 'simulator' || hash === 'analytics') {
        return hash as any;
      }
      if (window.location.pathname.includes('/pwd-electric-engineer-dashboard') || hash === 'pwd-electric-engineer-dashboard' ||
          window.location.pathname.includes('/pwd-chief-engineer-dashboard') || hash === 'pwd-chief-engineer-dashboard') {
        return 'command-center';
      }
    }
    return 'command-center';
  });

  const [directAdminOpen, setDirectAdminOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.location.hash === '#admin' || window.location.search.includes('tab=admin');
    }
    return false;
  });

  // Listen to Firebase Auth state for active session persistence
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        console.log("Firebase Auth active session:", firebaseUser.email);
      }
    });

    return () => unsubscribe();
  }, []);

  // Listen to hash and pathname changes in browser
  useEffect(() => {
    const handleNavigation = () => {
      const hash = window.location.hash.replace('#', '');
      const pathname = window.location.pathname;

      if (hash === 'admin') {
        setDirectAdminOpen(true);
        setActiveTab('admin');
      } else if (hash === 'citizen-portal' || hash === 'command-center' || hash === 'simulator' || hash === 'analytics') {
        setActiveTab(hash as any);
        setDirectAdminOpen(false);
      } else if (pathname.includes('/pwd-electric-engineer-dashboard') || hash === 'pwd-electric-engineer-dashboard' ||
                 pathname.includes('/pwd-chief-engineer-dashboard') || hash === 'pwd-chief-engineer-dashboard') {
        setActiveTab('command-center');
        setDirectAdminOpen(false);
      }
    };

    window.addEventListener('hashchange', handleNavigation);
    window.addEventListener('popstate', handleNavigation);
    return () => {
      window.removeEventListener('hashchange', handleNavigation);
      window.removeEventListener('popstate', handleNavigation);
    };
  }, []);

  const handleTabChange = (tab: 'command-center' | 'simulator' | 'citizen-portal' | 'analytics' | 'admin') => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      window.location.hash = `#${tab}`;
    }
  };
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

  // Fetch all initial dataset with safe settling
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
        api.getIssues().catch(() => []),
        api.getSensors().catch(() => []),
        api.getPredictions().catch(() => []),
        api.getMetrics().catch(() => ({
          city_health_score: 87,
          active_issues: 37,
          active_sensors: 12842,
          critical_alerts: 4,
          infrastructure_health: 91,
          ai_predictions_count: 128,
          last_computed: new Date().toISOString(),
        })),
        api.getAlerts().catch(() => []),
        api.getCitizenReports().catch(() => []),
      ]);

      if (issuesRes && issuesRes.length > 0) setIssues(issuesRes);
      if (sensorsRes && sensorsRes.length > 0) setSensors(sensorsRes);
      if (predictionsRes && predictionsRes.length > 0) setPredictions(predictionsRes);
      if (metricsRes) setMetrics(metricsRes);
      if (alertsRes && alertsRes.length > 0) setAlerts(alertsRes);
      if (reportsRes && reportsRes.length > 0) setCitizenReports(reportsRes);
    } catch (err) {
      console.warn('Dataset initialization note:', err);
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

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error('Logout error:', e);
    }
    try {
      sessionStorage.removeItem('civictwin_user');
    } catch (e) {
      console.error(e);
    }
    setCurrentUser(null);
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '/');
      window.location.hash = '';
    }
  };

  // 1. Initial System Boot Sequence
  if (!bootCompleted) {
    return <BootSequence onComplete={handleBootComplete} />;
  }

  // 2. Authentication First: If no user is logged in and not in direct Admin mode, show PortalLoginPage
  if (!currentUser) {
    if (directAdminOpen || activeTab === 'admin') {
      return (
        <div className="min-h-screen bg-[#05090f] text-[#f2f5fa] font-sans flex flex-col">
          <AdminPortal
            onRefreshData={fetchData}
            onExitToPublicView={() => {
              setDirectAdminOpen(false);
              handleTabChange('citizen-portal');
            }}
          />
        </div>
      );
    }

    const isElectricRoute = typeof window !== 'undefined' && (
      window.location.pathname.includes('/pwd-electric-engineer-dashboard') ||
      window.location.hash === '#pwd-electric-engineer-dashboard'
    );
    const isChiefRoute = typeof window !== 'undefined' && (
      window.location.pathname.includes('/pwd-chief-engineer-dashboard') ||
      window.location.hash === '#pwd-chief-engineer-dashboard'
    );

    return (
      <PortalLoginPage
        initialRole={isElectricRoute ? 'ee' : isChiefRoute ? 'ce' : null}
        onLoginSuccess={handleLoginFromPortal}
        onOpenAdminDashboard={() => {
          setDirectAdminOpen(true);
          handleTabChange('admin');
        }}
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
        setActiveTab={handleTabChange}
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
                onNavigateToCitizenReports={() => handleTabChange('citizen-portal')}
              />
            ) : currentUser.subRole === 'pwd_civic' ? (
              <CivicDepartmentView
                user={currentUser}
                issues={issues}
                sensors={sensors}
                alerts={alerts}
                citizenReports={citizenReports}
                onUpdateIssueStatus={handleUpdateIssueStatus}
                onNavigateToCitizenReports={() => handleTabChange('citizen-portal')}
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
                onNavigateToSimulator={() => handleTabChange('simulator')}
                onNavigateToCitizen={() => handleTabChange('citizen-portal')}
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
            onNavigateToCommandCenter={() => handleTabChange('command-center')}
            onNavigateToAdmin={() => handleTabChange('admin')}
          />
        )}

        {/* Analytics View */}
        {activeTab === 'analytics' && <AnalyticsView />}

        {/* Admin Control Portal (Firestore & Firebase Auth) */}
        {activeTab === 'admin' && (
          <AdminPortal
            onRefreshData={fetchData}
            onExitToPublicView={() => handleTabChange('citizen-portal')}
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
