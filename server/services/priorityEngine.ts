import { CivicIssue } from '../db.js';

export class PriorityEngine {
  /**
   * Priority Score = Severity × Public Impact × Risk Probability × Urgency
   * Generates P1, P2, P3, P4 rankings
   */
  public calculatePriority(issue: {
    severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
    affectedCitizens: number;
    aiScore: number; // 0 - 100
  }): {
    priority: 'P1' | 'P2' | 'P3' | 'P4';
    rankScore: number;
  } {
    // Severity weight (1-4)
    let sevWeight = 1;
    if (issue.severity === 'CRITICAL') sevWeight = 4.0;
    else if (issue.severity === 'HIGH') sevWeight = 3.0;
    else if (issue.severity === 'MEDIUM') sevWeight = 2.0;

    // Public Impact normalized (1-3)
    let impactWeight = 1.0;
    if (issue.affectedCitizens > 20000) impactWeight = 3.0;
    else if (issue.affectedCitizens > 8000) impactWeight = 2.2;
    else if (issue.affectedCitizens > 3000) impactWeight = 1.6;

    // Risk score multiplier (0.5 - 2.0)
    const riskMultiplier = Math.max(0.5, issue.aiScore / 50);

    const rankScore = Math.round(sevWeight * impactWeight * riskMultiplier * 10);

    let priority: 'P1' | 'P2' | 'P3' | 'P4' = 'P4';
    if (rankScore >= 65 || issue.aiScore >= 85 || issue.severity === 'CRITICAL') {
      priority = 'P1';
    } else if (rankScore >= 42 || issue.aiScore >= 65 || issue.severity === 'HIGH') {
      priority = 'P2';
    } else if (rankScore >= 24 || issue.aiScore >= 40) {
      priority = 'P3';
    }

    return { priority, rankScore };
  }
}

export const priorityEngine = new PriorityEngine();
