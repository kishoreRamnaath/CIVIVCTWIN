import { Router, Request, Response } from 'express';
import { db } from '../db.js';
import { predictionEngine } from '../services/predictionEngine.js';

export const predictionsRouter = Router();

predictionsRouter.get('/', (_req: Request, res: Response): void => {
  const predictions = db.getPredictions();
  res.json({
    total: predictions.length,
    predictions
  });
});

// Run real-time AI Prediction analysis across all city sensors and issues
predictionsRouter.post('/analyze', (_req: Request, res: Response): void => {
  const generated = predictionEngine.generatePredictions();
  for (const p of generated) {
    db.createPrediction(p);
  }
  res.json({
    message: 'AI Prediction Engine analysis complete',
    newPredictionsCount: generated.length,
    predictions: db.getPredictions()
  });
});
