import { Router, Request, Response } from 'express';
import { db, Sensor } from '../db.js';
import { sensorSimulator } from '../services/sensorSimulator.js';

export const sensorsRouter = Router();

sensorsRouter.get('/', (_req: Request, res: Response): void => {
  const sensors = db.getSensors();
  res.json({
    total: sensors.length,
    sensors
  });
});

sensorsRouter.get('/:id', (req: Request, res: Response): void => {
  const sensor = db.getSensorById(req.params.id);
  if (!sensor) {
    res.status(404).json({ error: 'Sensor not found' });
    return;
  }
  res.json(sensor);
});

sensorsRouter.post('/', (req: Request, res: Response): void => {
  const { name, sensor_type, location, zone, latitude, longitude, unit, normal_min, normal_max } = req.body;
  if (!name || !sensor_type || !location) {
    res.status(400).json({ error: 'Sensor name, type, and location are required' });
    return;
  }

  const newSensor: Sensor = {
    id: `SENS-MAN-${Date.now().toString().slice(-4)}`,
    name,
    sensor_type,
    location,
    zone: zone || 'Central Urban Sector',
    latitude: latitude ? Number(latitude) : 28.6139 + (Math.random() - 0.5) * 0.04,
    longitude: longitude ? Number(longitude) : 77.2090 + (Math.random() - 0.5) * 0.04,
    value: normal_min ? (normal_min + normal_max) / 2 : 25,
    unit: unit || 'units',
    status: 'NORMAL',
    normal_min: normal_min !== undefined ? Number(normal_min) : 10,
    normal_max: normal_max !== undefined ? Number(normal_max) : 80,
    last_updated: new Date().toISOString()
  };

  db.createSensor(newSensor);
  res.status(201).json(newSensor);
});

// Demo Anomaly Trigger: water_leak | flood_surge | traffic_gridlock | air_pollution
sensorsRouter.post('/spike', (req: Request, res: Response): void => {
  const type = req.body.type || 'water_leak';
  const result = sensorSimulator.triggerSpike(type);
  res.json({
    message: `Triggered simulated anomaly spike: ${type}`,
    sensor: result.target,
    alert: result.alert
  });
});
