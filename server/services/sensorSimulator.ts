import { db, Sensor, Alert } from '../db.js';
import { Response } from 'express';

export class SensorSimulator {
  private sseClients: Response[] = [];
  private intervalId: NodeJS.Timeout | null = null;

  constructor() {
    this.startSimulationLoop();
  }

  public registerSSEClient(res: Response) {
    this.sseClients.push(res);
    res.on('close', () => {
      this.sseClients = this.sseClients.filter(c => c !== res);
    });
  }

  public broadcast(eventType: string, data: any) {
    const payload = `event: ${eventType}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of this.sseClients) {
      try {
        client.write(payload);
      } catch (err) {
        // client disconnected
      }
    }
  }

  public startSimulationLoop() {
    if (this.intervalId) return;

    this.intervalId = setInterval(() => {
      this.tick();
    }, 4000);
  }

  public stopSimulationLoop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private tick() {
    const sensors = db.getSensors();
    const updatedSensors: Sensor[] = [];
    const newAlerts: Alert[] = [];

    for (const sensor of sensors) {
      let delta = (Math.random() - 0.5) * 1.5;
      let newValue = sensor.value;

      if (sensor.sensor_type === 'Temperature') {
        delta = (Math.random() - 0.5) * 0.4;
        newValue = Math.max(18, Math.min(42, Number((sensor.value + delta).toFixed(1))));
      } else if (sensor.sensor_type === 'Water Pressure') {
        delta = (Math.random() - 0.5) * 0.08;
        newValue = Math.max(1.2, Math.min(5.5, Number((sensor.value + delta).toFixed(2))));
      } else if (sensor.sensor_type === 'Air Quality') {
        delta = (Math.random() - 0.5) * 3;
        newValue = Math.max(20, Math.min(300, Math.round(sensor.value + delta)));
      } else if (sensor.sensor_type === 'Traffic Flow') {
        delta = (Math.random() - 0.5) * 4;
        newValue = Math.max(10, Math.min(120, Math.round(sensor.value + delta)));
      } else if (sensor.sensor_type === 'Drainage Level') {
        delta = (Math.random() - 0.5) * 1.2;
        newValue = Math.max(5, Math.min(99, Number((sensor.value + delta).toFixed(1))));
      } else if (sensor.sensor_type === 'Waste Bin Fill') {
        delta = Math.random() > 0.7 ? 1 : 0;
        newValue = Math.min(100, Math.round(sensor.value + delta));
      } else if (sensor.sensor_type === 'Road Vibration') {
        delta = (Math.random() - 0.5) * 0.2;
        newValue = Math.max(0.2, Math.min(8.0, Number((sensor.value + delta).toFixed(2))));
      }

      // Check status
      let newStatus: Sensor['status'] = 'NORMAL';
      if (newValue > sensor.normal_max * 1.2 || (sensor.sensor_type === 'Water Pressure' && newValue < sensor.normal_min * 0.7)) {
        newStatus = 'CRITICAL';
      } else if (newValue > sensor.normal_max || (sensor.sensor_type === 'Water Pressure' && newValue < sensor.normal_min)) {
        newStatus = 'WARNING';
      }

      const updated = db.updateSensor(sensor.id, {
        value: newValue,
        status: newStatus
      });

      if (updated) {
        updatedSensors.push(updated);
      }
    }

    // Broadcast live telemetry update
    if (this.sseClients.length > 0) {
      this.broadcast('telemetry', {
        timestamp: new Date().toISOString(),
        sensors: updatedSensors,
        system_metrics: db.getSystemMetrics()
      });
    }
  }

  /**
   * Manually inject an anomaly spike for live judge demonstration
   */
  public triggerSpike(sensorType: 'water_leak' | 'flood_surge' | 'traffic_gridlock' | 'air_pollution') {
    const sensors = db.getSensors();
    let target: Sensor | undefined;
    let alert: Alert | undefined;

    if (sensorType === 'water_leak') {
      target = sensors.find(s => s.sensor_type === 'Water Pressure');
      if (target) {
        db.updateSensor(target.id, { value: 1.65, status: 'CRITICAL' });
        alert = db.createAlert({
          id: `ALT-SPK-${Date.now()}`,
          type: 'CRITICAL',
          title: 'Immediate Pressure Loss Anomaly',
          message: `Feeder line ${target.name} plunged to 1.65 bar. AI Risk model flagged 94% confidence burst.`,
          zone: target.zone,
          source: 'IoT Sensor',
          status: 'ACTIVE',
          created_at: new Date().toISOString()
        });
      }
    } else if (sensorType === 'flood_surge') {
      target = sensors.find(s => s.sensor_type === 'Drainage Level');
      if (target) {
        db.updateSensor(target.id, { value: 92.4, status: 'CRITICAL' });
        alert = db.createAlert({
          id: `ALT-SPK-${Date.now()}`,
          type: 'CRITICAL',
          title: 'Drainage Culvert Level Exceeded 90%',
          message: `${target.name} breached safety threshold. Urban runoff inundation imminent.`,
          zone: target.zone,
          source: 'IoT Sensor',
          status: 'ACTIVE',
          created_at: new Date().toISOString()
        });
      }
    } else if (sensorType === 'traffic_gridlock') {
      target = sensors.find(s => s.sensor_type === 'Traffic Flow');
      if (target) {
        db.updateSensor(target.id, { value: 114, status: 'CRITICAL' });
        alert = db.createAlert({
          id: `ALT-SPK-${Date.now()}`,
          type: 'HIGH',
          title: 'Expressway Gridlock Anomaly',
          message: `${target.name} recorded severe saturation at 114 veh/min with 40min queue build-up.`,
          zone: target.zone,
          source: 'IoT Sensor',
          status: 'ACTIVE',
          created_at: new Date().toISOString()
        });
      }
    } else if (sensorType === 'air_pollution') {
      target = sensors.find(s => s.sensor_type === 'Air Quality');
      if (target) {
        db.updateSensor(target.id, { value: 245, status: 'CRITICAL' });
        alert = db.createAlert({
          id: `ALT-SPK-${Date.now()}`,
          type: 'HIGH',
          title: 'Severe Particulate Spike (AQI 245)',
          message: `${target.name} detected dangerous PM2.5 threshold breach.`,
          zone: target.zone,
          source: 'IoT Sensor',
          status: 'ACTIVE',
          created_at: new Date().toISOString()
        });
      }
    }

    this.broadcast('alert', {
      alert,
      sensor: target,
      system_metrics: db.getSystemMetrics()
    });

    return { target, alert };
  }
}

export const sensorSimulator = new SensorSimulator();
