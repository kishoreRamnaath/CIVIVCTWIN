import express, { Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import { createServer as createViteServer } from 'vite';

import { authRouter } from './server/routes/auth.js';
import { issuesRouter } from './server/routes/issues.js';
import { sensorsRouter } from './server/routes/sensors.js';
import { predictionsRouter } from './server/routes/predictions.js';
import { simulationRouter } from './server/routes/simulation.js';
import { analyticsRouter } from './server/routes/analytics.js';
import { alertsRouter } from './server/routes/alerts.js';
import { citizenReportsRouter } from './server/routes/citizenReports.js';
import { aiAssistantRouter } from './server/routes/aiAssistant.js';
import { sensorSimulator } from './server/services/sensorSimulator.js';
import { db } from './server/db.js';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // API Health Check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'online',
      platform: 'CivicTwin Smart City Digital Twin Engine',
      version: '1.0.0',
      timestamp: new Date().toISOString()
    });
  });

  // REST API Routes
  app.use('/api/auth', authRouter);
  app.use('/api/issues', issuesRouter);
  app.use('/api/sensors', sensorsRouter);
  app.use('/api/predictions', predictionsRouter);
  app.use('/api/simulation', simulationRouter);
  app.use('/api/analytics', analyticsRouter);
  app.use('/api/alerts', alertsRouter);
  app.use('/api/citizen-reports', citizenReportsRouter);
  app.use('/api/ai/assistant', aiAssistantRouter);

  // Real-time SSE Stream Endpoint for Live IoT Telemetry & Alerts
  app.get('/api/stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    // Send initial snapshot
    res.write(`event: snapshot\ndata: ${JSON.stringify({
      sensors: db.getSensors(),
      alerts: db.getAlerts().filter(a => a.status === 'ACTIVE'),
      metrics: db.getSystemMetrics()
    })}\n\n`);

    sensorSimulator.registerSSEClient(res);
  });

  // Admin DB Reset Route for Demos
  app.post('/api/admin/reset-db', (_req: Request, res: Response) => {
    const data = db.resetToSeed();
    res.json({ message: 'Database reset to initial demo seeds', metrics: data.system_metrics });
  });

  // Vite Middleware Setup
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[CivicTwin] Server active and listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('[CivicTwin] Failed to start server:', err);
});
