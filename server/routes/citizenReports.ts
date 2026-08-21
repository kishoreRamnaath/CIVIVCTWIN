import { Router, Request, Response } from 'express';
import { db, CitizenReport, CivicIssue } from '../db.js';
import { aiEngine } from '../services/aiEngine.js';
import { priorityEngine } from '../services/priorityEngine.js';
import { sensorSimulator } from '../services/sensorSimulator.js';

export const citizenReportsRouter = Router();

// GET /api/citizen-reports
citizenReportsRouter.get('/', (_req: Request, res: Response): void => {
  const reports = db.getCitizenReports();
  res.json({
    total: reports.length,
    reports
  });
});

// POST /api/citizen-reports/suggest-category - AI Auto-Suggest Category from Description
citizenReportsRouter.post('/suggest-category', async (req: Request, res: Response): Promise<void> => {
  try {
    const { description = '', problem_statement = '', location = '' } = req.body;
    const suggestion = await aiEngine.suggestCategoryFromText(description, problem_statement || location);
    res.json({
      success: true,
      ...suggestion,
    });
  } catch (err: any) {
    console.error('Error suggesting category with AI:', err);
    // Fallback safe return
    const fallback = aiEngine.classifyCategoryByNLP(`${req.body.problem_statement || ''} ${req.body.description || ''}`);
    res.json({
      success: true,
      ...fallback,
    });
  }
});

// POST /api/citizen-reports
citizenReportsRouter.post('/', (req: Request, res: Response): void => {
  const {
    user_id = 'usr-cit-01',
    user_name = 'Citizen Contributor',
    title = '',
    problem_statement = '',
    issue_type = 'Road Damage',
    location = 'Sector 4 Junction, Chennai',
    latitude,
    longitude,
    description = '',
    image
  } = req.body;

  const lat = latitude ? Number(latitude) : 13.0827 + (Math.random() - 0.5) * 0.06;
  const lng = longitude ? Number(longitude) : 80.2707 + (Math.random() - 0.5) * 0.06;

  const statement = problem_statement || title || description || issue_type;

  // 1. AI NLP Classification
  const aiClassification = aiEngine.classifyCitizenReport(statement, issue_type);

  // 2. Multi-factor AI Risk Scoring
  const riskAnalysis = aiEngine.calculateRiskScore({
    category: issue_type,
    severity: aiClassification.severity,
    affectedCitizens: aiClassification.affectedEstimate,
  });

  // 3. AI Priority Calculation
  const priorityResult = priorityEngine.calculatePriority({
    severity: aiClassification.severity,
    affectedCitizens: aiClassification.affectedEstimate,
    aiScore: riskAnalysis.totalRiskScore
  });

  // 4. AI Data Fusion & Clustering Check
  const matchedCluster = aiEngine.findClusterMatch(lat, lng, issue_type);
  let isMerged = false;
  let targetIssueId = '';

  if (matchedCluster) {
    isMerged = true;
    targetIssueId = matchedCluster.id;
    // Update existing issue cluster count and increment affected citizen weight
    db.updateIssue(matchedCluster.id, {
      cluster_count: matchedCluster.cluster_count + 1,
      reported_by: `Citizen Cluster (${matchedCluster.cluster_count + 1} reports)`,
      affected_citizens: matchedCluster.affected_citizens + 1200,
      ai_score: Math.min(99, matchedCluster.ai_score + 2)
    });
  } else {
    // Create new Civic Issue from report
    const newCivicIssue: CivicIssue = {
      id: `ISS-${Date.now().toString().slice(-4)}`,
      title: problem_statement || title || `${issue_type}: ${aiClassification.subClassification}`,
      description: description || `Reported at ${location}`,
      category: (issue_type as any) || 'Other',
      latitude: lat,
      longitude: lng,
      severity: aiClassification.severity,
      ai_score: riskAnalysis.totalRiskScore,
      priority: priorityResult.priority,
      status: 'Reported',
      reported_by: user_name,
      affected_citizens: aiClassification.affectedEstimate,
      estimated_cost_inr: aiClassification.estimatedCostINR,
      recommended_action: aiClassification.recommendedAction,
      cluster_count: 1,
      zone: location,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    db.createIssue(newCivicIssue);
    targetIssueId = newCivicIssue.id;

    sensorSimulator.broadcast('issue_created', newCivicIssue);
  }

  const report: CitizenReport = {
    id: `CR-${Date.now().toString().slice(-4)}`,
    user_id,
    user_name,
    title: problem_statement || title || issue_type,
    problem_statement: problem_statement || title || issue_type,
    issue_type,
    location,
    latitude: lat,
    longitude: lng,
    description,
    image,
    status: isMerged ? 'Merged' : 'Verified',
    ai_classification: aiClassification.subClassification,
    ai_confidence: aiClassification.confidence,
    severity: aiClassification.severity,
    priority: priorityResult.priority,
    created_at: new Date().toISOString()
  };

  db.createCitizenReport(report);

  // Broadcast
  sensorSimulator.broadcast('citizen_report', {
    report,
    isMerged,
    targetIssueId
  });

  res.status(201).json({
    message: isMerged ? 'Report clustered and merged into existing civic issue' : 'Report verified and new civic issue created',
    report,
    aiPipeline: {
      step1: '✓ Issue classified as ' + aiClassification.subClassification,
      step2: `✓ AI Confidence: ${aiClassification.confidence}%`,
      step3: `✓ Severity: ${aiClassification.severity} | Priority: ${priorityResult.priority}`,
      step4: isMerged ? `✓ Clustered with existing Issue ${targetIssueId}` : `✓ Registered as new Issue ${targetIssueId}`,
    },
    riskScore: riskAnalysis.totalRiskScore,
    isMerged,
    targetIssueId
  });
});
