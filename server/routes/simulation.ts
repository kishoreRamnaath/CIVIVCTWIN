import { Router, Request, Response } from 'express';
import { db } from '../db.js';
import { simulationEngine } from '../services/simulationEngine.js';

export const simulationRouter = Router();

// POST /api/simulation/run
simulationRouter.post('/run', (req: Request, res: Response): void => {
  const {
    drainageImprovement = 50,
    rainfall = 50,
    trafficOptimization = 50,
    infrastructureInvestment = 50,
    scenarioName
  } = req.body;

  const result = simulationEngine.runSimulation({
    drainageImprovement: Number(drainageImprovement),
    rainfall: Number(rainfall),
    trafficOptimization: Number(trafficOptimization),
    infrastructureInvestment: Number(infrastructureInvestment),
    scenarioName
  });

  res.json(result);
});

// GET /api/simulation/history
simulationRouter.get('/history', (_req: Request, res: Response): void => {
  const history = db.getSimulations();
  res.json({
    total: history.length,
    simulations: history
  });
});
