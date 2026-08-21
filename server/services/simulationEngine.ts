import { SimulationResult, db } from '../db.js';

export interface SimulationParams {
  drainageImprovement: number;      // 0 - 100
  rainfall: number;                 // 0 - 100
  trafficOptimization: number;      // 0 - 100
  infrastructureInvestment: number; // 0 - 100
  scenarioName?: string;
}

export class SimulationEngine {
  /**
   * Runs multi-variable urban dynamic mathematical model
   */
  public runSimulation(params: SimulationParams): SimulationResult {
    const drainage = Math.max(0, Math.min(100, params.drainageImprovement));
    const rain = Math.max(0, Math.min(100, params.rainfall));
    const trafficOpt = Math.max(0, Math.min(100, params.trafficOptimization));
    const infra = Math.max(0, Math.min(100, params.infrastructureInvestment));

    // Baseline "Before" conditions computed from rainfall & standard untreated urban state
    const beforeFloodRisk = Math.min(96, Math.max(25, Math.round(35 + rain * 0.55)));
    const beforeTraffic = Math.min(94, Math.max(30, Math.round(45 + rain * 0.25 + 15)));
    const beforeCommute = Math.min(65, Math.max(22, Math.round(28 + (beforeTraffic / 100) * 22)));
    const beforeDrainageCap = Math.max(35, Math.round(75 - rain * 0.35));
    const beforeAQI = Math.min(220, Math.max(70, Math.round(110 + (beforeTraffic / 100) * 45)));
    const beforeResponseTime = Number((12 + (beforeTraffic / 100) * 9).toFixed(1));

    // "After" conditions computed with policy mitigations applied
    // Flood risk reduces significantly with drainageImprovement and infra investment
    const floodMitigationFactor = (drainage * 0.65 + infra * 0.35) / 100;
    const afterFloodRisk = Math.max(12, Math.round(beforeFloodRisk * (1 - floodMitigationFactor * 0.72)));

    // Traffic congestion decreases with traffic optimization + infrastructure
    const trafficMitigationFactor = (trafficOpt * 0.70 + infra * 0.30) / 100;
    const afterTraffic = Math.max(18, Math.round(beforeTraffic * (1 - trafficMitigationFactor * 0.58)));

    // Commute time directly responds to traffic reduction
    const afterCommute = Math.max(16, Math.round(beforeCommute - (beforeTraffic - afterTraffic) * 0.45));

    // Drainage capacity expands with drainage improvement
    const afterDrainageCap = Math.min(98, Math.round(beforeDrainageCap + drainage * 0.45));

    // AQI improves as idling congestion drops
    const afterAQI = Math.max(55, Math.round(beforeAQI - (beforeTraffic - afterTraffic) * 0.55));

    // Emergency response time drops with clearer arteries
    const afterResponseTime = Number((beforeResponseTime * (1 - trafficMitigationFactor * 0.42)).toFixed(1));

    // Percentage impact calculations
    const floodReduction = Math.round(((beforeFloodRisk - afterFloodRisk) / beforeFloodRisk) * 100);
    const trafficReduction = Math.round(((beforeTraffic - afterTraffic) / beforeTraffic) * 100);
    const responseImprovement = Math.round(((beforeResponseTime - afterResponseTime) / beforeResponseTime) * 100);
    const commuteSavedMin = Math.round(beforeCommute - afterCommute);
    const economicSavingLakhs = Number(((commuteSavedMin * 0.85) + (floodReduction * 0.18) + (infra * 0.12)).toFixed(1));

    const result: SimulationResult = {
      id: `SIM-${Date.now()}`,
      scenario: params.scenarioName || `Simulated Policy [Drainage: ${drainage}%, Traffic: ${trafficOpt}%, Infra: ${infra}%]`,
      parameters: {
        drainageImprovement: drainage,
        rainfall: rain,
        trafficOptimization: trafficOpt,
        infrastructureInvestment: infra,
      },
      before_metrics: {
        floodRisk: beforeFloodRisk,
        trafficCongestion: beforeTraffic,
        commuteTime: beforeCommute,
        drainageCapacity: beforeDrainageCap,
        aqi: beforeAQI,
        emergencyResponseTime: beforeResponseTime,
      },
      after_metrics: {
        floodRisk: afterFloodRisk,
        trafficCongestion: afterTraffic,
        commuteTime: afterCommute,
        drainageCapacity: afterDrainageCap,
        aqi: afterAQI,
        emergencyResponseTime: afterResponseTime,
      },
      impact: {
        floodReduction,
        trafficReduction,
        responseImprovement,
        commuteSavedMin,
        economicSavingLakhs,
      },
      created_at: new Date().toISOString(),
    };

    db.createSimulation(result);
    return result;
  }
}

export const simulationEngine = new SimulationEngine();
