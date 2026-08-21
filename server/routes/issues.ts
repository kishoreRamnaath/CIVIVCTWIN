import { Router, Request, Response } from 'express';
import { db, CivicIssue } from '../db.js';
import { aiEngine } from '../services/aiEngine.js';
import { priorityEngine } from '../services/priorityEngine.js';
import { sensorSimulator } from '../services/sensorSimulator.js';

export const issuesRouter = Router();

// GET all issues with optional filtering
issuesRouter.get('/', (req: Request, res: Response): void => {
  let issues = db.getIssues();
  const { category, severity, status, search } = req.query;

  if (category && typeof category === 'string') {
    issues = issues.filter(i => i.category.toLowerCase() === category.toLowerCase());
  }
  if (severity && typeof severity === 'string') {
    issues = issues.filter(i => i.severity.toLowerCase() === severity.toLowerCase());
  }
  if (status && typeof status === 'string') {
    issues = issues.filter(i => i.status.toLowerCase() === status.toLowerCase());
  }
  if (search && typeof search === 'string') {
    const q = search.toLowerCase();
    issues = issues.filter(i =>
      i.title.toLowerCase().includes(q) ||
      i.description.toLowerCase().includes(q) ||
      i.zone.toLowerCase().includes(q)
    );
  }

  res.json({
    total: issues.length,
    issues
  });
});

// GET single issue
issuesRouter.get('/:id', (req: Request, res: Response): void => {
  const issue = db.getIssueById(req.params.id);
  if (!issue) {
    res.status(404).json({ error: 'Issue not found' });
    return;
  }
  res.json(issue);
});

// POST create new issue (with AI Risk & Priority Analysis)
issuesRouter.post('/', (req: Request, res: Response): void => {
  const {
    title,
    description,
    category,
    latitude,
    longitude,
    reported_by,
    zone
  } = req.body;

  if (!title || !category) {
    res.status(400).json({ error: 'Title and category are required' });
    return;
  }

  const baseLat = latitude ? Number(latitude) : 28.6139 + (Math.random() - 0.5) * 0.05;
  const baseLng = longitude ? Number(longitude) : 77.2090 + (Math.random() - 0.5) * 0.05;

  // Run AI classification
  const aiClassification = aiEngine.classifyCitizenReport(description || title, category);
  
  // Calculate AI Risk Score
  const riskAnalysis = aiEngine.calculateRiskScore({
    category,
    severity: aiClassification.severity,
    affectedCitizens: aiClassification.affectedEstimate,
  });

  // Calculate AI Priority
  const priorityResult = priorityEngine.calculatePriority({
    severity: aiClassification.severity,
    affectedCitizens: aiClassification.affectedEstimate,
    aiScore: riskAnalysis.totalRiskScore
  });

  const newIssue: CivicIssue = {
    id: `ISS-${Date.now().toString().slice(-4)}`,
    title,
    description: description || title,
    category,
    latitude: baseLat,
    longitude: baseLng,
    severity: aiClassification.severity,
    ai_score: riskAnalysis.totalRiskScore,
    priority: priorityResult.priority,
    status: 'Reported',
    reported_by: reported_by || 'Citizen App',
    affected_citizens: aiClassification.affectedEstimate,
    estimated_cost_inr: aiClassification.estimatedCostINR,
    recommended_action: aiClassification.recommendedAction,
    cluster_count: 1,
    zone: zone || 'Central Urban Sector',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  db.createIssue(newIssue);

  // Broadcast alert if critical
  if (newIssue.severity === 'CRITICAL' || newIssue.ai_score >= 80) {
    db.createAlert({
      id: `ALT-ISS-${Date.now()}`,
      type: 'CRITICAL',
      title: `Critical Civic Issue: ${newIssue.title}`,
      message: `AI Risk Index ${newIssue.ai_score}/100. Priority P1 assigned.`,
      zone: newIssue.zone,
      source: 'AI Prediction',
      status: 'ACTIVE',
      created_at: new Date().toISOString()
    });
  }

  sensorSimulator.broadcast('issue_created', newIssue);

  res.status(201).json({
    message: 'Issue created with AI risk & priority score',
    issue: newIssue,
    riskBreakdown: riskAnalysis
  });
});

// PUT update issue (e.g. status transition: Reported -> Investigating -> Assigned -> In Progress -> Resolved)
issuesRouter.put('/:id', (req: Request, res: Response): void => {
  const { status, recommended_action, estimated_cost_inr, priority } = req.body;
  const existing = db.getIssueById(req.params.id);

  if (!existing) {
    res.status(404).json({ error: 'Issue not found' });
    return;
  }

  const updated = db.updateIssue(req.params.id, {
    ...(status && { status }),
    ...(recommended_action && { recommended_action }),
    ...(estimated_cost_inr && { estimated_cost_inr }),
    ...(priority && { priority })
  });

  sensorSimulator.broadcast('issue_updated', updated);

  res.json({
    message: `Issue ${req.params.id} updated successfully`,
    issue: updated
  });
});

// DELETE issue
issuesRouter.delete('/:id', (req: Request, res: Response): void => {
  const success = db.deleteIssue(req.params.id);
  if (!success) {
    res.status(404).json({ error: 'Issue not found' });
    return;
  }
  sensorSimulator.broadcast('issue_deleted', { id: req.params.id });
  res.json({ message: 'Issue deleted' });
});
