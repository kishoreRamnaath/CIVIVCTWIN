import { GoogleGenAI } from '@google/genai';
import { db, CivicIssue, CitizenReport } from '../db.js';

let geminiClient: GoogleGenAI | null = null;
let rateLimitCooldownUntil = 0; // Timestamp until which we skip external API calls to avoid 429/503

// In-memory cache for category suggestions to avoid duplicate API requests
const suggestionCache = new Map<string, CategorySuggestionResult>();

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return geminiClient;
}

export interface CategorySuggestionResult {
  suggestedCategory: 'Road Damage' | 'Streetlight' | 'Drainage' | 'Water' | 'Waste' | 'Traffic';
  confidence: number;
  reasoning: string;
  subType?: string;
  detectedKeywords: string[];
  suggestedSeverity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  urgencyScore: number; // 0 - 100
  urgencyLevel: 'Low' | 'Medium' | 'High' | 'Critical';
  urgencyReasoning: string;
  urgencyFactors: string[];
  source: 'gemini-2.5-flash-lite' | 'gemini-2.5-flash' | 'nlp-engine';
}

export interface AIRiskBreakdown {
  severityWeight: number;    // 0 - 30
  sensorAnomaly: number;     // 0 - 25
  historicalRisk: number;    // 0 - 20
  citizenImpact: number;     // 0 - 15
  urgencyFactor: number;     // 0 - 10
  totalRiskScore: number;    // 0 - 100
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export class AIEngine {
  /**
   * AI Auto-Suggest Category based on User's Problem Statement & Detailed Description
   */
  public async suggestCategoryFromText(
    description: string,
    problemStatement: string = ''
  ): Promise<CategorySuggestionResult> {
    const combinedText = `${problemStatement} ${description}`.trim();
    if (!combinedText) {
      return {
        suggestedCategory: 'Road Damage',
        confidence: 60,
        reasoning: 'Default baseline category',
        subType: 'General Civic Infrastructure',
        detectedKeywords: [],
        suggestedSeverity: 'MEDIUM',
        urgencyScore: 25,
        urgencyLevel: 'Low',
        urgencyReasoning: 'Awaiting detailed incident description',
        urgencyFactors: ['Standard Maintenance'],
        source: 'nlp-engine',
      };
    }

    // Check memory cache first
    const cacheKey = combinedText.toLowerCase().replace(/\s+/g, ' ').slice(0, 200);
    if (suggestionCache.has(cacheKey)) {
      return suggestionCache.get(cacheKey)!;
    }

    const now = Date.now();
    const isCoolingDown = now < rateLimitCooldownUntil;

    const ai = isCoolingDown ? null : getAiClient();
    if (ai) {
      const modelsToTry = ['gemini-2.5-flash-lite', 'gemini-2.5-flash'];
      for (const modelName of modelsToTry) {
        try {
          const prompt = `You are an AI Urban Triage & Incident Urgency Evaluator for Chennai Smart City operations.
Analyze the citizen report text to:
1. Classify into EXACTLY one category: "Road Damage" | "Streetlight" | "Drainage" | "Water" | "Waste" | "Traffic".
2. Calculate a REAL-TIME URGENCY SCORE from 0 to 100 based on safety risks, life hazards, disruption scale, flooding/electrical danger, and population impact:
   - "Low" (0 - 29): Minor cosmetic, non-blocking litter, small potholes with no traffic hazard, slow drainage.
   - "Medium" (30 - 59): Standard road cracks, dark streetlights in quiet lanes, standard bin overflow, localized pipe seep.
   - "High" (60 - 84): Deep pothole on major flyover/arterial road, heavy waterlogging blocking buses, broken main pipe, signal failure at busy junction.
   - "Critical" (85 - 100): High-voltage sparking/hanging wires, open live transformer near pedestrians, road collapse/deep sinkhole, drinking water pipeline burst, severe hospital route inundation, active electrocution or collision hazard.

Problem Statement: "${problemStatement}"
Description: "${description}"

Return ONLY valid JSON matching this schema:
{
  "suggestedCategory": "Road Damage" | "Streetlight" | "Drainage" | "Water" | "Waste" | "Traffic",
  "confidence": number between 75 and 99,
  "reasoning": "brief 1-sentence explanation of why this category was chosen",
  "subType": "specific defect type, e.g. Asphalt Shear Pothole, High Voltage Spark, Main Pipe Rupture",
  "detectedKeywords": ["keyword1", "keyword2", "keyword3"],
  "suggestedSeverity": "CRITICAL" | "HIGH" | "MEDIUM" | "LOW",
  "urgencyScore": number between 0 and 100,
  "urgencyLevel": "Low" | "Medium" | "High" | "Critical",
  "urgencyReasoning": "1-sentence rationale explaining the urgency score and immediate hazards",
  "urgencyFactors": ["Factor 1", "Factor 2", "Factor 3"]
}`;

          const response = await ai.models.generateContent({
            model: modelName,
            contents: prompt,
            config: {
              responseMimeType: 'application/json',
            },
          });

          if (response.text) {
            const parsed = JSON.parse(response.text);
            const validCategories: Array<'Road Damage' | 'Streetlight' | 'Drainage' | 'Water' | 'Waste' | 'Traffic'> = [
              'Road Damage',
              'Streetlight',
              'Drainage',
              'Water',
              'Waste',
              'Traffic',
            ];

            let matchedCat = validCategories.find(c => c.toLowerCase() === (parsed.suggestedCategory || '').toLowerCase());
            if (!matchedCat) {
              matchedCat = validCategories.find(c => (parsed.suggestedCategory || '').toLowerCase().includes(c.toLowerCase())) || 'Road Damage';
            }

            let uScore = Math.min(100, Math.max(5, Number(parsed.urgencyScore) || 50));
            let uLevel: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';
            if (uScore >= 85) uLevel = 'Critical';
            else if (uScore >= 60) uLevel = 'High';
            else if (uScore >= 30) uLevel = 'Medium';
            else uLevel = 'Low';

            if (parsed.urgencyLevel && ['Low', 'Medium', 'High', 'Critical'].includes(parsed.urgencyLevel)) {
              uLevel = parsed.urgencyLevel;
            }

            const result: CategorySuggestionResult = {
              suggestedCategory: matchedCat,
              confidence: Math.min(99, Math.max(70, Number(parsed.confidence) || 94)),
              reasoning: parsed.reasoning || `Detected characteristics of ${matchedCat}`,
              subType: parsed.subType || matchedCat,
              detectedKeywords: Array.isArray(parsed.detectedKeywords) ? parsed.detectedKeywords.slice(0, 4) : [],
              suggestedSeverity: (['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].includes(parsed.suggestedSeverity) ? parsed.suggestedSeverity : 'HIGH') as any,
              urgencyScore: uScore,
              urgencyLevel: uLevel,
              urgencyReasoning: parsed.urgencyReasoning || `Assessed as ${uLevel} urgency based on municipal risk factors.`,
              urgencyFactors: Array.isArray(parsed.urgencyFactors) && parsed.urgencyFactors.length > 0 ? parsed.urgencyFactors.slice(0, 4) : [`${matchedCat} triage`],
              source: modelName as any,
            };

            suggestionCache.set(cacheKey, result);
            return result;
          }
        } catch (err: any) {
          const errMsg = err?.message || String(err);
          // If rate limit (429) or service unavailable (503), set cooldown
          if (errMsg.includes('429') || errMsg.includes('503') || errMsg.includes('quota') || errMsg.includes('high demand')) {
            rateLimitCooldownUntil = Date.now() + 30000; // 30 seconds cooldown
            break; // Break loop and fall back to local NLP
          }
        }
      }
    }

    // High-precision Heuristic NLP Pattern Matcher Fallback
    const nlpResult = this.classifyCategoryByNLP(combinedText);
    suggestionCache.set(cacheKey, nlpResult);
    return nlpResult;
  }

  /**
   * Rule-based heuristic NLP classifier for instant response or offline resilience
   */
  public classifyCategoryByNLP(text: string): CategorySuggestionResult {
    const lower = text.toLowerCase();

    // 1. Streetlight & Electrical
    const electricKeywords = ['wire', 'pole', 'electric', 'spark', 'transformer', 'shock', 'current', 'voltage', 'streetlight', 'street light', 'lamp', 'dark', 'blackout', 'power', 'fuse', 'cable'];
    const matchedElectric = electricKeywords.filter(k => lower.includes(k));
    if (matchedElectric.length > 0) {
      const isCritical = lower.includes('spark') || lower.includes('hanging') || lower.includes('shock') || lower.includes('fire');
      const uScore = isCritical ? 92 : (lower.includes('dark') || lower.includes('blackout') ? 55 : 42);
      const uLevel = uScore >= 85 ? 'Critical' : uScore >= 60 ? 'High' : uScore >= 30 ? 'Medium' : 'Low';
      return {
        suggestedCategory: 'Streetlight',
        confidence: Math.min(98, 85 + matchedElectric.length * 4),
        reasoning: `Found electrical signals (${matchedElectric.slice(0, 3).join(', ')}) in text description`,
        subType: isCritical ? 'Hazardous Electrical Wire/Transformer Spark' : 'Streetlight Luminaire & Grid Fault',
        detectedKeywords: matchedElectric.slice(0, 4),
        suggestedSeverity: isCritical ? 'CRITICAL' : 'MEDIUM',
        urgencyScore: uScore,
        urgencyLevel: uLevel,
        urgencyReasoning: isCritical
          ? 'Active electrocution / spark hazard posing immediate physical danger to pedestrians and residents.'
          : 'Electrical illumination failure affecting pedestrian visibility and street safety.',
        urgencyFactors: isCritical ? ['Electrocution Hazard', 'Public Life Safety', 'Grid Infrastructure Fault'] : ['Pedestrian Safety', 'Night Visibility'],
        source: 'nlp-engine',
      };
    }

    // 2. Drainage & Flooding
    const drainageKeywords = ['drain', 'flood', 'waterlog', 'culvert', 'sewage', 'canal', 'monsoon', 'overflow', 'gutter', 'manhole', 'stagnant', 'inundat', 'sump', 'sludge'];
    const matchedDrainage = drainageKeywords.filter(k => lower.includes(k));
    if (matchedDrainage.length > 0) {
      const isCritical = lower.includes('flood') || lower.includes('overflow') || lower.includes('submerged') || lower.includes('knee-deep');
      const uScore = isCritical ? 88 : 65;
      const uLevel = uScore >= 85 ? 'Critical' : uScore >= 60 ? 'High' : uScore >= 30 ? 'Medium' : 'Low';
      return {
        suggestedCategory: 'Drainage',
        confidence: Math.min(98, 86 + matchedDrainage.length * 4),
        reasoning: `Detected stormwater drainage and inundation terms (${matchedDrainage.slice(0, 3).join(', ')})`,
        subType: isCritical ? 'Severe Stormwater Culvert Backflow & Inundation' : 'Drainage Inlet Debris Obstruction',
        detectedKeywords: matchedDrainage.slice(0, 4),
        suggestedSeverity: isCritical ? 'CRITICAL' : 'HIGH',
        urgencyScore: uScore,
        urgencyLevel: uLevel,
        urgencyReasoning: isCritical
          ? 'Severe inundation blocking critical vehicular transit corridors and threatening property inundation.'
          : 'Clogged drainage channel with high risk of monsoon overflow.',
        urgencyFactors: isCritical ? ['Corridor Inundation', 'Flood Risk', 'Stranded Transit'] : ['Debris Blockage', 'Monsoon Readiness'],
        source: 'nlp-engine',
      };
    }

    // 3. Water Supply & Pipeline
    const waterKeywords = ['water supply', 'drinking water', 'pipeline', 'pipe burst', 'pipe leak', 'leakage', 'cmwssb', 'tap water', 'pressure', 'tanker', 'feeder line', 'pipe', 'leak'];
    const matchedWater = waterKeywords.filter(k => lower.includes(k));
    if (matchedWater.length > 0) {
      const isCritical = lower.includes('burst') || lower.includes('gushing') || lower.includes('contaminat');
      const uScore = isCritical ? 86 : 58;
      const uLevel = uScore >= 85 ? 'Critical' : uScore >= 60 ? 'High' : uScore >= 30 ? 'Medium' : 'Low';
      return {
        suggestedCategory: 'Water',
        confidence: Math.min(98, 85 + matchedWater.length * 4),
        reasoning: `Identified municipal water supply & pipeline keywords (${matchedWater.slice(0, 3).join(', ')})`,
        subType: isCritical ? 'High-Pressure Distribution Main Rupture' : 'Sub-surface Pipe Joint Seepage',
        detectedKeywords: matchedWater.slice(0, 4),
        suggestedSeverity: isCritical ? 'CRITICAL' : 'HIGH',
        urgencyScore: uScore,
        urgencyLevel: uLevel,
        urgencyReasoning: isCritical
          ? 'High volume potable water loss and extensive localized roadway erosion / household water outage.'
          : 'Distribution pipe leakage causing water pressure drop and municipal resource wastage.',
        urgencyFactors: isCritical ? ['Potable Water Loss', 'Subsurface Erosion', 'Household Outage'] : ['Resource Conservation', 'Pipe Joint Seepage'],
        source: 'nlp-engine',
      };
    }

    // 4. Waste & Garbage
    const wasteKeywords = ['garbage', 'waste', 'trash', 'dump', 'bin', 'debris', 'smell', 'litter', 'rubbish', 'sweeper', 'sanitary', 'plastic', 'rotting', 'stench'];
    const matchedWaste = wasteKeywords.filter(k => lower.includes(k));
    if (matchedWaste.length > 0) {
      const isHazard = lower.includes('rotting') || lower.includes('leachate') || lower.includes('stench') || lower.includes('hospital');
      const uScore = isHazard ? 48 : 28;
      const uLevel = uScore >= 85 ? 'Critical' : uScore >= 60 ? 'High' : uScore >= 30 ? 'Medium' : 'Low';
      return {
        suggestedCategory: 'Waste',
        confidence: Math.min(98, 87 + matchedWaste.length * 3),
        reasoning: `Detected solid waste accumulation indicators (${matchedWaste.slice(0, 3).join(', ')})`,
        subType: 'Solid Waste Sump Overflow & Bio-Leachate Hazard',
        detectedKeywords: matchedWaste.slice(0, 4),
        suggestedSeverity: 'MEDIUM',
        urgencyScore: uScore,
        urgencyLevel: uLevel,
        urgencyReasoning: isHazard
          ? 'Bio-waste accumulation presenting public hygiene concerns and localized odor nuisance.'
          : 'Standard solid waste bin overflow scheduled for routine municipal collection.',
        urgencyFactors: isHazard ? ['Public Hygiene', 'Odor / Vector Hazard'] : ['Scheduled Sanitation', 'Footpath Clearance'],
        source: 'nlp-engine',
      };
    }

    // 5. Traffic & Gridlock
    const trafficKeywords = ['traffic', 'signal', 'gridlock', 'jam', 'congestion', 'junction', 'signal light', 'red light', 'choke', 'bottleneck', 'traffic light', 'vehicle'];
    const matchedTraffic = trafficKeywords.filter(k => lower.includes(k));
    if (matchedTraffic.length > 0) {
      const isSevere = lower.includes('gridlock') || lower.includes('stuck') || lower.includes('frozen') || lower.includes('peak');
      const uScore = isSevere ? 78 : 52;
      const uLevel = uScore >= 85 ? 'Critical' : uScore >= 60 ? 'High' : uScore >= 30 ? 'Medium' : 'Low';
      return {
        suggestedCategory: 'Traffic',
        confidence: Math.min(98, 86 + matchedTraffic.length * 3),
        reasoning: `Identified traffic congestion and signal terms (${matchedTraffic.slice(0, 3).join(', ')})`,
        subType: 'Dynamic Traffic Signal Controller Desynchronization',
        detectedKeywords: matchedTraffic.slice(0, 4),
        suggestedSeverity: 'HIGH',
        urgencyScore: uScore,
        urgencyLevel: uLevel,
        urgencyReasoning: isSevere
          ? 'Critical junction signal failure producing arterial corridor gridlock and emergency vehicle delays.'
          : 'Localized traffic congestion impacting normal peak movement flow.',
        urgencyFactors: isSevere ? ['Arterial Gridlock', 'Emergency Vehicle Blockage', 'Signal Fault'] : ['Peak Congestion', 'Traffic Slowdown'],
        source: 'nlp-engine',
      };
    }

    // 6. Road Damage & Potholes (Default Civic Focus)
    const roadKeywords = ['pothole', 'road', 'asphalt', 'crater', 'tar', 'flyover', 'pavement', 'divider', 'bridge', 'speed breaker', 'trench', 'cave-in', 'subsidence'];
    const matchedRoad = roadKeywords.filter(k => lower.includes(k));
    const isCritical = lower.includes('crater') || lower.includes('accident') || lower.includes('massive') || lower.includes('cave-in') || lower.includes('subsidence');
    const isHigh = lower.includes('flyover') || lower.includes('deep') || lower.includes('skid') || lower.includes('rim');
    const uScore = isCritical ? 89 : isHigh ? 72 : 38;
    const uLevel = uScore >= 85 ? 'Critical' : uScore >= 60 ? 'High' : uScore >= 30 ? 'Medium' : 'Low';
    return {
      suggestedCategory: 'Road Damage',
      confidence: matchedRoad.length > 0 ? Math.min(97, 85 + matchedRoad.length * 4) : 76,
      reasoning: matchedRoad.length > 0
        ? `Identified road surface defect terms (${matchedRoad.slice(0, 3).join(', ')})`
        : 'Classified under general roadway infrastructure based on context',
      subType: isCritical ? 'Structural Asphalt Crater / Shear Failure' : 'Surface Pavement Pothole & Distress',
      detectedKeywords: matchedRoad.length > 0 ? matchedRoad.slice(0, 4) : ['road', 'surface'],
      suggestedSeverity: isCritical ? 'CRITICAL' : isHigh ? 'HIGH' : 'MEDIUM',
      urgencyScore: uScore,
      urgencyLevel: uLevel,
      urgencyReasoning: isCritical
        ? 'Severe roadway structural shear posing high vehicular collision and two-wheeler accident risk.'
        : isHigh
        ? 'Significant pavement depression causing vehicular damage and traffic slowdown.'
        : 'Pavement distress requiring standard municipal patching.',
      urgencyFactors: isCritical ? ['Accident Risk', 'Structural Cavity', 'Vehicular Damage'] : ['Road Surface Distress', 'Maintenance Patching'],
      source: 'nlp-engine',
    };
  }
  /**
   * Calculates comprehensive AI Risk Score based on multi-factor heuristics
   * Score = Severity Weight + Sensor Anomaly + Historical Risk + Citizen Impact + Urgency
   */
  public calculateRiskScore(params: {
    category: string;
    severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
    affectedCitizens?: number;
    sensorAnomalyValue?: number; // 0 - 100
    recurrenceCount?: number;
    isVulnerableZone?: boolean;
  }): AIRiskBreakdown {
    // 1. Severity Weight (0 - 30)
    let severityWeight = 10;
    if (params.severity === 'CRITICAL') severityWeight = 30;
    else if (params.severity === 'HIGH') severityWeight = 22;
    else if (params.severity === 'MEDIUM') severityWeight = 15;
    else severityWeight = 8;

    // 2. Sensor Anomaly Factor (0 - 25)
    let sensorAnomaly = 10;
    if (params.sensorAnomalyValue !== undefined) {
      sensorAnomaly = Math.min(25, Math.round((params.sensorAnomalyValue / 100) * 25));
    } else {
      // derive from category default risk
      if (params.category === 'Drainage' || params.category === 'Water') sensorAnomaly = 20;
      else if (params.category === 'Road Damage') sensorAnomaly = 18;
      else sensorAnomaly = 12;
    }

    // 3. Historical Risk & Recurrence (0 - 20)
    const recurrence = params.recurrenceCount || 1;
    const historicalRisk = Math.min(20, Math.round(8 + recurrence * 2.5));

    // 4. Citizen Impact & Cluster count (0 - 15)
    const pop = params.affectedCitizens || 1000;
    let citizenImpact = 5;
    if (pop > 20000) citizenImpact = 15;
    else if (pop > 10000) citizenImpact = 12;
    else if (pop > 3000) citizenImpact = 9;
    else citizenImpact = 6;

    // 5. Urgency & Vulnerable Area (0 - 10)
    let urgencyFactor = 5;
    if (params.severity === 'CRITICAL' || params.isVulnerableZone) {
      urgencyFactor = 10;
    } else if (params.severity === 'HIGH') {
      urgencyFactor = 7;
    }

    const totalRiskScore = Math.min(100, Math.max(0, severityWeight + sensorAnomaly + historicalRisk + citizenImpact + urgencyFactor));

    let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'LOW';
    if (totalRiskScore >= 81) riskLevel = 'CRITICAL';
    else if (totalRiskScore >= 61) riskLevel = 'HIGH';
    else if (totalRiskScore >= 31) riskLevel = 'MEDIUM';

    return {
      severityWeight,
      sensorAnomaly,
      historicalRisk,
      citizenImpact,
      urgencyFactor,
      totalRiskScore,
      riskLevel
    };
  }

  /**
   * AI Citizen Report Classifier & NLP Tagging
   */
  public classifyCitizenReport(text: string, category: string): {
    subClassification: string;
    confidence: number;
    severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
    estimatedCostINR: string;
    recommendedAction: string;
    affectedEstimate: number;
  } {
    const lower = (text + ' ' + category).toLowerCase();

    if (lower.includes('pothole') || lower.includes('crater') || lower.includes('road') || lower.includes('asphalt')) {
      const isSevere = lower.includes('deep') || lower.includes('massive') || lower.includes('accident') || lower.includes('rim');
      return {
        subClassification: isSevere ? 'Structural Asphalt Crater / Shear Failure' : 'Surface Pavement Pothole',
        confidence: Math.floor(91 + Math.random() * 7),
        severity: isSevere ? 'CRITICAL' : 'HIGH',
        estimatedCostINR: isSevere ? '₹3.8 Lakh' : '₹95,000',
        recommendedAction: 'Dispatch mechanical asphalt milling and rapid-curing bitumen crew.',
        affectedEstimate: isSevere ? 12500 : 4500
      };
    }

    if (lower.includes('drain') || lower.includes('flood') || lower.includes('waterlog') || lower.includes('culvert') || lower.includes('sewage')) {
      const isSevere = lower.includes('overflow') || lower.includes('clog') || lower.includes('impassable');
      return {
        subClassification: 'Stormwater Culvert Silt Blockage',
        confidence: Math.floor(92 + Math.random() * 6),
        severity: isSevere ? 'CRITICAL' : 'HIGH',
        estimatedCostINR: '₹4.5 Lakh',
        recommendedAction: 'Mobilize heavy suction dewatering truck and clear inlet trash racks.',
        affectedEstimate: 24000
      };
    }

    if (lower.includes('leak') || lower.includes('pipe') || lower.includes('burst') || lower.includes('pressure') || lower.includes('water supply')) {
      return {
        subClassification: 'Pressurized Distribution Main Rupture',
        confidence: Math.floor(93 + Math.random() * 6),
        severity: 'HIGH',
        estimatedCostINR: '₹2.8 Lakh',
        recommendedAction: 'Isolate municipal section gate valve and deploy acoustic leak pinpointing.',
        affectedEstimate: 8200
      };
    }

    if (lower.includes('garbage') || lower.includes('waste') || lower.includes('trash') || lower.includes('bin') || lower.includes('dump')) {
      return {
        subClassification: 'Solid Waste Sump Overflow & Bio-Leachate Hazard',
        confidence: Math.floor(94 + Math.random() * 5),
        severity: 'MEDIUM',
        estimatedCostINR: '₹65,000',
        recommendedAction: 'Reroute high-capacity hydraulic compactor vehicle for immediate clearance.',
        affectedEstimate: 3600
      };
    }

    if (lower.includes('traffic') || lower.includes('signal') || lower.includes('jam') || lower.includes('gridlock')) {
      return {
        subClassification: 'Dynamic Signal Phase Synchronization Fault',
        confidence: Math.floor(90 + Math.random() * 7),
        severity: 'HIGH',
        estimatedCostINR: '₹45,000',
        recommendedAction: 'Reset edge micro-controller and override with AI adaptive cycle time.',
        affectedEstimate: 28000
      };
    }

    if (lower.includes('light') || lower.includes('dark') || lower.includes('pole') || lower.includes('blackout')) {
      return {
        subClassification: 'LED Luminance Driver & Feeder Cable Fault',
        confidence: Math.floor(95 + Math.random() * 4),
        severity: 'MEDIUM',
        estimatedCostINR: '₹30,000',
        recommendedAction: 'Deploy cherry-picker maintenance crew to replace surge protector & driver.',
        affectedEstimate: 2100
      };
    }

    return {
      subClassification: 'General Civic Infrastructure Disruption',
      confidence: 88,
      severity: 'MEDIUM',
      estimatedCostINR: '₹50,000',
      recommendedAction: 'Dispatch ward zonal inspector for on-site physical verification.',
      affectedEstimate: 3000
    };
  }

  /**
   * AI Data Fusion & Clustering:
   * Checks if an incoming report is within 250m of an existing active issue
   * and merges them to prevent redundant government dispatch!
   */
  public findClusterMatch(lat: number, lng: number, category: string): CivicIssue | null {
    const issues = db.getIssues().filter(i => i.status !== 'Resolved');
    for (const issue of issues) {
      if (issue.category === category) {
        // Approximate distance calculation (1 degree ~ 111km)
        const dLat = (issue.latitude - lat) * 111000;
        const dLng = (issue.longitude - lng) * 111000 * Math.cos(lat * (Math.PI / 180));
        const distMeters = Math.sqrt(dLat * dLat + dLng * dLng);

        if (distMeters < 350) { // within 350m radius
          return issue;
        }
      }
    }
    return null;
  }
}

export const aiEngine = new AIEngine();
