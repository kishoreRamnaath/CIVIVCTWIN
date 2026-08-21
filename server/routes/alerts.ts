import { Router, Request, Response } from 'express';
import { db } from '../db.js';

export const alertsRouter = Router();

alertsRouter.get('/', (_req: Request, res: Response): void => {
  const alerts = db.getAlerts();
  res.json({
    total: alerts.length,
    activeCount: alerts.filter(a => a.status === 'ACTIVE').length,
    alerts
  });
});

alertsRouter.put('/:id/read', (req: Request, res: Response): void => {
  const updated = db.updateAlert(req.params.id, { status: 'ACKNOWLEDGED' });
  if (!updated) {
    res.status(404).json({ error: 'Alert not found' });
    return;
  }
  res.json({ message: 'Alert acknowledged', alert: updated });
});

alertsRouter.post('/clear-all', (_req: Request, res: Response): void => {
  const alerts = db.getAlerts();
  for (const a of alerts) {
    db.updateAlert(a.id, { status: 'RESOLVED' });
  }
  res.json({ message: 'All alerts cleared' });
});
