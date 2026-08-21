import { Router, Request, Response } from 'express';
import { db } from '../db.js';

export const analyticsRouter = Router();

// GET /api/analytics/overview
analyticsRouter.get('/overview', (_req: Request, res: Response): void => {
  const metrics = db.getSystemMetrics();
  const issues = db.getIssues();
  const sensors = db.getSensors();
  const alerts = db.getAlerts();
  const predictions = db.getPredictions();

  // Category counts
  const categoryCounts: Record<string, number> = {};
  for (const issue of issues) {
    categoryCounts[issue.category] = (categoryCounts[issue.category] || 0) + 1;
  }

  // Priority distribution
  const priorityCounts = {
    P1: issues.filter(i => i.priority === 'P1').length,
    P2: issues.filter(i => i.priority === 'P2').length,
    P3: issues.filter(i => i.priority === 'P3').length,
    P4: issues.filter(i => i.priority === 'P4').length,
  };

  // Status breakdown
  const statusCounts = {
    Reported: issues.filter(i => i.status === 'Reported').length,
    Investigating: issues.filter(i => i.status === 'Investigating').length,
    Assigned: issues.filter(i => i.status === 'Assigned').length,
    InProgress: issues.filter(i => i.status === 'In Progress').length,
    Resolved: issues.filter(i => i.status === 'Resolved').length,
  };

  // 7-day trend
  const last7Days = [
    { day: 'Day -6', reported: 12, resolved: 9, aiPredicted: 8 },
    { day: 'Day -5', reported: 15, resolved: 14, aiPredicted: 11 },
    { day: 'Day -4', reported: 22, resolved: 18, aiPredicted: 16 },
    { day: 'Day -3', reported: 18, resolved: 16, aiPredicted: 14 },
    { day: 'Day -2', reported: 29, resolved: 21, aiPredicted: 24 },
    { day: 'Yesterday', reported: 34, resolved: 28, aiPredicted: 31 },
    { day: 'Today', reported: issues.length, resolved: statusCounts.Resolved, aiPredicted: predictions.length }
  ];

  res.json({
    metrics,
    categoryCounts,
    priorityCounts,
    statusCounts,
    last7Days,
    totalSensors: sensors.length,
    activeAlerts: alerts.filter(a => a.status === 'ACTIVE').length
  });
});

// GET /api/analytics/issues
analyticsRouter.get('/issues', (_req: Request, res: Response): void => {
  const issues = db.getIssues();
  const bySeverity = {
    CRITICAL: issues.filter(i => i.severity === 'CRITICAL').length,
    HIGH: issues.filter(i => i.severity === 'HIGH').length,
    MEDIUM: issues.filter(i => i.severity === 'MEDIUM').length,
    LOW: issues.filter(i => i.severity === 'LOW').length,
  };

  const responseEfficiency = [
    { department: 'Roads & Highways', avgResolutionHours: 14.2, targetHours: 18, satisfaction: 88 },
    { department: 'Stormwater & Drainage', avgResolutionHours: 8.5, targetHours: 12, satisfaction: 92 },
    { department: 'Water Supply', avgResolutionHours: 6.1, targetHours: 8, satisfaction: 95 },
    { department: 'Solid Waste Management', avgResolutionHours: 4.3, targetHours: 6, satisfaction: 94 },
    { department: 'Traffic & Signals', avgResolutionHours: 3.2, targetHours: 4, satisfaction: 91 },
    { department: 'Streetlight Grid', avgResolutionHours: 12.0, targetHours: 24, satisfaction: 89 }
  ];

  res.json({
    bySeverity,
    responseEfficiency,
    totalIssues: issues.length
  });
});

// GET /api/analytics/infrastructure
analyticsRouter.get('/infrastructure', (_req: Request, res: Response): void => {
  const domains = [
    { name: 'Road Network', health: 92, status: 'Optimal', monitoredKm: '1,284 km', activeIssues: 17, leadIndicator: 'Vibration & Crack index' },
    { name: 'Storm Drainage', health: 74, status: 'Surge Risk', monitoredKm: '412 km', activeIssues: 8, leadIndicator: 'Culvert Hydrostatic Level' },
    { name: 'Water Distribution', health: 88, status: 'Good', monitoredKm: '890 km', activeIssues: 4, leadIndicator: 'Pressure Gradient & Flow' },
    { name: 'Solid Waste', health: 81, status: 'Satisfactory', monitoredKm: '92 Hubs', activeIssues: 3, leadIndicator: 'Ultrasonic Bin Capacity' },
    { name: 'Traffic Grid', health: 79, status: 'Moderate Load', monitoredKm: '148 Junctions', activeIssues: 5, leadIndicator: 'Optical Queue Radar' },
    { name: 'Lighting & Power', health: 96, status: 'Excellent', monitoredKm: '24,000 Poles', activeIssues: 2, leadIndicator: 'Smart Photocell Telemetry' }
  ];

  res.json({
    overallHealth: 87,
    domains
  });
});
