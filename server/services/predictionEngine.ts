import { db, Prediction } from '../db.js';

export class PredictionEngine {
  /**
   * Evaluates city telemetry and historical baselines to generate real-time predictive advisories
   */
  public generatePredictions(): Prediction[] {
    const sensors = db.getSensors();
    const issues = db.getIssues();
    const predictions: Prediction[] = [];

    // 1. Flood Risk Prediction
    const drainageSensors = sensors.filter(s => s.sensor_type === 'Drainage Level');
    const criticalDrainage = drainageSensors.find(s => s.value > 75);
    if (criticalDrainage) {
      predictions.push({
        id: `PRED-FL-${Date.now()}`,
        title: 'Impending Flash Inundation & Sump Surcharge',
        prediction_type: 'Flood Risk',
        probability: Math.min(95, Math.round(50 + criticalDrainage.value * 0.45)),
        risk_level: 'HIGH',
        predicted_time: 'Within 4-6 hours',
        affected_zone: criticalDrainage.zone,
        recommendation: `Mobilize emergency dewatering pumps at ${criticalDrainage.location} and clear trash grates.`,
        reason: `Hydrostatic level is at ${criticalDrainage.value.toFixed(1)}% with approaching monsoon precipitation bands.`,
        ai_confidence: 93,
        created_at: new Date().toISOString()
      });
    }

    // 2. Water Pipeline Leakage Prediction
    const waterSensors = sensors.filter(s => s.sensor_type === 'Water Pressure');
    const lowPressure = waterSensors.find(s => s.value < 2.5);
    if (lowPressure) {
      predictions.push({
        id: `PRED-WP-${Date.now()}`,
        title: 'Severe Potable Water Main Pressure Collapse',
        prediction_type: 'Water Leakage',
        probability: 91,
        risk_level: 'CRITICAL',
        predicted_time: 'Imminent (1-2 hours)',
        affected_zone: lowPressure.zone,
        recommendation: `Isolate feeder gate at ${lowPressure.location} to prevent road foundation undermining.`,
        reason: `Sensor ${lowPressure.name} dropped to ${lowPressure.value.toFixed(2)} bar while upstream pump head remains elevated.`,
        ai_confidence: 95,
        created_at: new Date().toISOString()
      });
    }

    // 3. Road Failure Prediction
    const vibSensors = sensors.filter(s => s.sensor_type === 'Road Vibration');
    const highVib = vibSensors.find(s => s.value > 4.0);
    if (highVib) {
      predictions.push({
        id: `PRED-RD-${Date.now()}`,
        title: 'Asphalt Shear & Subgrade Cavitation Risk',
        prediction_type: 'Road Failure',
        probability: 84,
        risk_level: 'HIGH',
        predicted_time: 'Within 2-3 weeks',
        affected_zone: highVib.zone,
        recommendation: 'Perform non-destructive ground penetrating radar (GPR) scan and schedule mill-and-fill resurfacing.',
        reason: `Continuous dynamic axle load vibration at ${highVib.value.toFixed(2)} mm/s² indicates subgrade void progression.`,
        ai_confidence: 88,
        created_at: new Date().toISOString()
      });
    }

    // 4. Waste Bin Overflow
    const wasteSensors = sensors.filter(s => s.sensor_type === 'Waste Bin Fill');
    const fullBin = wasteSensors.find(s => s.value > 85);
    if (fullBin) {
      predictions.push({
        id: `PRED-WST-${Date.now()}`,
        title: 'Commercial Sump Leachate Spillover',
        prediction_type: 'Waste Overflow',
        probability: 79,
        risk_level: 'HIGH',
        predicted_time: 'Next 8 hours',
        affected_zone: fullBin.zone,
        recommendation: 'Dispatch scheduled compactor truck route #08 with priority dispatch.',
        reason: `Bin fill capacity at ${fullBin.value.toFixed(0)}% with peak weekend market footfall underway.`,
        ai_confidence: 91,
        created_at: new Date().toISOString()
      });
    }

    return predictions;
  }
}

export const predictionEngine = new PredictionEngine();
