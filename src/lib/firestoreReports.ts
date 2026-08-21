import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db, auth } from './firebase';

export interface FirestoreCitizenReport {
  id: string;
  reportId?: string;
  userId?: string;
  reporterName?: string;
  reporterEmail?: string;
  reporter_name: string;
  reporter_email: string;
  reporter_phone?: string;
  reporter_ward?: string;
  reporter_id?: string;
  issueType?: string;
  issue_type?: string;
  category: 'Road Damage' | 'Drainage' | 'Waste' | 'Streetlight' | 'Traffic' | 'Water' | 'Other';
  problem_statement: string;
  title: string;
  description: string;
  address?: string;
  location: string;
  latitude: number;
  longitude: number;
  imageUrl?: string;
  image_url?: string;
  status: 'Pending' | 'In Progress' | 'Resolved';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  ai_confidence?: number;
  ai_category_match?: boolean;
  ai_triage_notes?: string;
  admin_notes?: string;
  assigned_department?: string;
  assigned_officer?: string;
  resolved_at?: string;
  resolved_by?: string;
  createdAt?: string;
  updatedAt?: string;
  created_at: string;
  updated_at?: string;
}

// PRIMARY FIRESTORE COLLECTION AS SPECIFIED
export const PRIMARY_COLLECTION = 'reports';
export const LEGACY_COLLECTION = 'citizen_reports';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return new Error(JSON.stringify(errInfo));
}

/**
 * Initial realistic seed reports for Chennai city infrastructure
 */
const SEED_REPORTS: Omit<FirestoreCitizenReport, 'id'>[] = [
  {
    reportId: 'REP-2026-001',
    userId: 'usr-cit-101',
    reporterName: 'Sundararajan V.',
    reporterEmail: 'sundar.v@gmail.com',
    reporter_name: 'Sundararajan V.',
    reporter_email: 'sundar.v@gmail.com',
    reporter_phone: '+91 98401 22891',
    reporter_ward: 'Ward 141 - T. Nagar Central',
    reporter_id: 'CIT-2026-2891',
    issueType: 'Road Damage',
    issue_type: 'Road Damage',
    category: 'Road Damage',
    title: 'Severe Caved Pothole & Damaged Kerb on Usman Road Flyover',
    problem_statement: 'Deep 8-inch hazardous crater on northern descending slope causing vehicle swerving',
    description: 'A deep crater has developed near pillar 142 on the downward ramp of Usman Road Flyover. Two motorcyclists skid during yesterday evening traffic. Bitumen has completely eroded exposing sharp crushed stone base.',
    address: 'Usman Road Flyover, T. Nagar, Chennai - Ward 141',
    location: 'Usman Road Flyover, T. Nagar, Chennai - Ward 141',
    latitude: 13.0418,
    longitude: 80.2341,
    imageUrl: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800&q=80',
    image_url: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800&q=80',
    status: 'Pending',
    severity: 'CRITICAL',
    priority: 'P1',
    ai_confidence: 94,
    ai_category_match: true,
    ai_triage_notes: 'High vehicular vulnerability on arterial corridor. Immediate cold-mix asphalt patch required.',
    assigned_department: 'PWD Highways & Road Assets',
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    created_at: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
  },
  {
    reportId: 'REP-2026-002',
    userId: 'usr-cit-102',
    reporterName: 'Priya Meenakshi',
    reporterEmail: 'priya.meena@outlook.com',
    reporter_name: 'Priya Meenakshi',
    reporter_email: 'priya.meena@outlook.com',
    reporter_phone: '+91 94440 91823',
    reporter_ward: 'Ward 178 - Velachery West',
    reporter_id: 'CIT-2026-1823',
    issueType: 'Drainage',
    issue_type: 'Drainage',
    category: 'Drainage',
    title: 'Stormwater Drain Culvert Clogged & Overflowing into Residential Lane',
    problem_statement: 'Silt and plastic waste blocking 3-foot precast concrete storm culvert',
    description: 'During the heavy rains, the main stormwater inlet on 100 Feet Road got blocked by construction debris. Foul water is stagnating up to 1.5 feet deep outside houses 14 to 28.',
    address: '100 Feet Road, Velachery West, Chennai - Ward 178',
    location: '100 Feet Road, Velachery West, Chennai - Ward 178',
    latitude: 12.9815,
    longitude: 80.2180,
    imageUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb186f5f7?w=800&q=80',
    image_url: 'https://images.unsplash.com/photo-1541888946425-d0fbb186f5f7?w=800&q=80',
    status: 'In Progress',
    severity: 'HIGH',
    priority: 'P2',
    ai_confidence: 91,
    ai_category_match: true,
    ai_triage_notes: 'Risk of localized urban inundation and mosquito breeding. Super sucker suction unit assigned.',
    assigned_department: 'Greater Chennai Corporation (GCC) Stormwater Works',
    assigned_officer: 'Er. S. Murugesan (GCC AE)',
    admin_notes: 'GCC Jet rodding machine dispatched from Guindy depot. Silt removal in progress.',
    createdAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    created_at: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
  },
  {
    reportId: 'REP-2026-003',
    userId: 'usr-cit-103',
    reporterName: 'Anand Krishnamurthy',
    reporterEmail: 'anand.k@yahoo.co.in',
    reporter_name: 'Anand Krishnamurthy',
    reporter_email: 'anand.k@yahoo.co.in',
    reporter_phone: '+91 97908 44102',
    reporter_ward: 'Ward 102 - Anna Nagar West',
    reporter_id: 'CIT-2026-4102',
    issueType: 'Streetlight',
    issue_type: 'Streetlight',
    category: 'Streetlight',
    title: 'High-Tension Streetlight Transformer Sparking & 8 Poles Dark',
    problem_statement: 'Short circuit sparks at feeder pillar causing complete street darkness',
    description: 'Feeder pillar box FP-09 on 2nd Avenue has exposed frayed wires emitting visible blue sparks during humidity. Complete 350-meter stretch of the residential lane is pitch dark creating safety hazards.',
    address: '2nd Avenue, Anna Nagar Central, Chennai - Ward 102',
    location: '2nd Avenue, Anna Nagar Central, Chennai - Ward 102',
    latitude: 13.0850,
    longitude: 80.2101,
    imageUrl: 'https://images.unsplash.com/photo-1509390874185-57d822543d47?w=800&q=80',
    image_url: 'https://images.unsplash.com/photo-1509390874185-57d822543d47?w=800&q=80',
    status: 'Pending',
    severity: 'HIGH',
    priority: 'P1',
    ai_confidence: 96,
    ai_category_match: true,
    ai_triage_notes: 'Electrocution and fire hazard detected. Immediate TANGEDCO/PWD Electrical crew lockout needed.',
    assigned_department: 'PWD Electrical & SCADA Lighting',
    createdAt: new Date(Date.now() - 1000 * 60 * 320).toISOString(),
    created_at: new Date(Date.now() - 1000 * 60 * 320).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 320).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 320).toISOString(),
  },
  {
    reportId: 'REP-2026-004',
    userId: 'usr-cit-104',
    reporterName: 'Deepak Narayanan',
    reporterEmail: 'deepak.n@gmail.com',
    reporter_name: 'Deepak Narayanan',
    reporter_email: 'deepak.n@gmail.com',
    reporter_phone: '+91 98840 55124',
    reporter_ward: 'Ward 124 - Mylapore Temple Zone',
    reporter_id: 'CIT-2026-5124',
    issueType: 'Waste',
    issue_type: 'Waste',
    category: 'Waste',
    title: 'Massive Solid Waste Overflow & Illegal Debris Dump',
    problem_statement: 'Commercial garbage piled up 4 feet high blocking pedestrian walkway',
    description: 'Four commercial food stalls have dumped large unsegregated garbage bags on the corner of South Mada Street. Cattle and stray animals are scattering the waste across the road.',
    address: 'South Mada Street, Mylapore, Chennai - Ward 124',
    location: 'South Mada Street, Mylapore, Chennai - Ward 124',
    latitude: 13.0335,
    longitude: 80.2690,
    imageUrl: 'https://images.unsplash.com/photo-1605600659908-0ef719419d41?w=800&q=80',
    image_url: 'https://images.unsplash.com/photo-1605600659908-0ef719419d41?w=800&q=80',
    status: 'Resolved',
    severity: 'MEDIUM',
    priority: 'P3',
    ai_confidence: 89,
    ai_category_match: true,
    ai_triage_notes: 'Sanitation hazard in high footfall heritage zone. Compactor truck dispatched.',
    assigned_department: 'Urbaser Sumeet / GCC Solid Waste Management',
    assigned_officer: 'Sanitary Inspector K. Balaji',
    admin_notes: 'Compactor vehicle #TN-09-GCC-4412 cleared 3.4 metric tonnes. Bleaching powder disinfected.',
    resolved_at: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
    resolved_by: 'Admin Office (Mylapore Division)',
    createdAt: new Date(Date.now() - 1000 * 60 * 600).toISOString(),
    created_at: new Date(Date.now() - 1000 * 60 * 600).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
  },
  {
    reportId: 'REP-2026-005',
    userId: 'usr-cit-105',
    reporterName: 'Suresh Babu',
    reporterEmail: 'suresh.babu@gmail.com',
    reporter_name: 'Suresh Babu',
    reporter_email: 'suresh.babu@gmail.com',
    reporter_phone: '+91 98410 77166',
    reporter_ward: 'Ward 166 - Guindy Industrial Estate',
    reporter_id: 'CIT-2026-7166',
    issueType: 'Water',
    issue_type: 'Water',
    category: 'Water',
    title: 'Ruptured Drinking Water Main Feeder Pipeline Gushing Clean Water',
    problem_statement: 'Underground CMWSSB distribution pipeline ruptured flooding street',
    description: 'High pressure 300mm ductile iron potable water pipe burst under the footpath opposite the post office. Thousands of liters of treated drinking water flooding the road and pressure lost to 400 households.',
    address: 'Kathipara Junction Link Road, Guindy, Chennai - Ward 166',
    location: 'Kathipara Junction Link Road, Guindy, Chennai - Ward 166',
    latitude: 13.0067,
    longitude: 80.2025,
    imageUrl: 'https://images.unsplash.com/photo-1584467735815-f778f274e296?w=800&q=80',
    image_url: 'https://images.unsplash.com/photo-1584467735815-f778f274e296?w=800&q=80',
    status: 'In Progress',
    severity: 'CRITICAL',
    priority: 'P1',
    ai_confidence: 95,
    ai_category_match: true,
    ai_triage_notes: 'Potable water wastage and road base softening risk. CMWSSB valve isolation initiated.',
    assigned_department: 'CMWSSB Water Supply Division',
    assigned_officer: 'Assistant Engineer V. Ramamurthy',
    admin_notes: 'Main sluice valve isolated at Kathipara junction. Excavator and collar clamp replacement underway.',
    createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    created_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
  {
    reportId: 'REP-2026-006',
    userId: 'usr-cit-106',
    reporterName: 'Meera Ramachandran',
    reporterEmail: 'meera.ram@techcorp.com',
    reporter_name: 'Meera Ramachandran',
    reporter_email: 'meera.ram@techcorp.com',
    reporter_phone: '+91 99620 33190',
    reporter_ward: 'Ward 190 - OMR IT Corridor',
    reporter_id: 'CIT-2026-3190',
    issueType: 'Traffic',
    issue_type: 'Traffic',
    category: 'Traffic',
    title: 'Traffic Signal Controller Failure & Blind Turn Hazard',
    problem_statement: 'Traffic light stuck on blinking amber at busy 4-way intersection',
    description: 'The master micro-controller for the 4-phase traffic light on Rajiv Gandhi Salai (OMR) has malfunctioned, leaving 8 lanes unmanaged during morning peak rush hour. Vehicles from SRP Tools are getting locked.',
    address: 'OMR SRP Tools Junction, Thoraipakkam, Chennai - Ward 190',
    location: 'OMR SRP Tools Junction, Thoraipakkam, Chennai - Ward 190',
    latitude: 12.9698,
    longitude: 80.2450,
    imageUrl: 'https://images.unsplash.com/photo-1508873696983-2df5293cb32f?w=800&q=80',
    image_url: 'https://images.unsplash.com/photo-1508873696983-2df5293cb32f?w=800&q=80',
    status: 'Resolved',
    severity: 'HIGH',
    priority: 'P2',
    ai_confidence: 92,
    ai_category_match: true,
    ai_triage_notes: 'Gridlock on arterial IT expressway. Traffic police manual override dispatched.',
    assigned_department: 'Greater Chennai Traffic Police & PWD ITS',
    assigned_officer: 'Traffic Inspector S. Ravichandran',
    admin_notes: 'Traffic police manual team deployed within 8 minutes. SCADA controller rebooted and timing synced.',
    resolved_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    resolved_by: 'Traffic Control Room',
    createdAt: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
    created_at: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
];

/**
 * Normalizes document snapshot from Firestore into uniform FirestoreCitizenReport
 */
function normalizeDocData(docSnap: any): FirestoreCitizenReport {
  const data = docSnap.data();
  const createdTime = data.createdAt || data.created_at || new Date().toISOString();
  const updatedTime = data.updatedAt || data.updated_at || createdTime;
  const repName = data.reporterName || data.reporter_name || data.user_name || 'Citizen Resident';
  const repEmail = data.reporterEmail || data.reporter_email || 'citizen@civictwin.gov.in';
  const issueCategory = data.category || data.issueType || data.issue_type || 'Road Damage';
  const loc = data.location || data.address || 'Chennai Central Zone';
  const img = data.imageUrl || data.image_url || data.image || '';

  return {
    id: docSnap.id,
    reportId: data.reportId || docSnap.id,
    userId: data.userId || data.user_id || auth.currentUser?.uid || 'anonymous-user',
    reporterName: repName,
    reporterEmail: repEmail,
    reporter_name: repName,
    reporter_email: repEmail,
    reporter_phone: data.reporter_phone || '+91 98401 00000',
    reporter_ward: data.reporter_ward || 'Ward 141 - Central',
    reporter_id: data.reporter_id || data.userId || `CIT-2026-${Math.floor(1000 + Math.random() * 9000)}`,
    issueType: issueCategory,
    issue_type: issueCategory,
    category: issueCategory,
    title: data.title || data.problem_statement || 'Civic Issue',
    problem_statement: data.problem_statement || data.title || 'Civic Grievance',
    description: data.description || '',
    address: loc,
    location: loc,
    latitude: Number(data.latitude) || 13.0827,
    longitude: Number(data.longitude) || 80.2707,
    imageUrl: img,
    image_url: img,
    status: (data.status === 'Processing' ? 'Pending' : data.status) || 'Pending',
    severity: data.severity || 'MEDIUM',
    priority: data.priority || 'P2',
    ai_confidence: data.ai_confidence || 88,
    ai_category_match: data.ai_category_match ?? true,
    ai_triage_notes: data.ai_triage_notes || '',
    admin_notes: data.admin_notes || '',
    assigned_department: data.assigned_department || '',
    assigned_officer: data.assigned_officer || '',
    resolved_at: data.resolved_at || '',
    resolved_by: data.resolved_by || '',
    createdAt: createdTime,
    created_at: createdTime,
    updatedAt: updatedTime,
    updated_at: updatedTime,
  };
}

/**
 * Subscribe to real-time updates from Firestore 'reports' collection
 */
export function subscribeToCitizenReports(
  onUpdate: (reports: FirestoreCitizenReport[]) => void,
  onError?: (error: Error) => void
): () => void {
  try {
    const q = query(collection(db, PRIMARY_COLLECTION));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const reports: FirestoreCitizenReport[] = [];
        snapshot.forEach((docSnap) => {
          reports.push(normalizeDocData(docSnap));
        });

        // Sort descending by created_at
        reports.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

        // If collection is completely empty, seed initial realistic items into Firestore
        if (reports.length === 0) {
          seedInitialFirestoreReports().catch((e) => console.warn('Auto-seed note:', e));
        } else {
          onUpdate(reports);
        }
      },
      (err) => {
        const handled = handleFirestoreError(err, OperationType.GET, PRIMARY_COLLECTION);
        if (onError) onError(handled);
      }
    );

    return unsubscribe;
  } catch (err: any) {
    const handled = handleFirestoreError(err, OperationType.GET, PRIMARY_COLLECTION);
    if (onError) onError(handled);
    return () => {};
  }
}

/**
 * Fetch all reports once from Firestore
 */
export async function getCitizenReportsFromFirestore(): Promise<FirestoreCitizenReport[]> {
  try {
    const snapshot = await getDocs(collection(db, PRIMARY_COLLECTION));
    const reports: FirestoreCitizenReport[] = [];
    snapshot.forEach((docSnap) => {
      reports.push(normalizeDocData(docSnap));
    });

    reports.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    if (reports.length === 0) {
      await seedInitialFirestoreReports();
      return getCitizenReportsFromFirestore();
    }

    return reports;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, PRIMARY_COLLECTION);
    return [];
  }
}

/**
 * Add a new Citizen Report directly into Firestore 'reports' collection
 * conforming to all requested fields:
 * - reportId
 * - userId
 * - reporter name
 * - reporter email
 * - issue type
 * - description
 * - image URL
 * - latitude
 * - longitude
 * - address/location
 * - priority
 * - status
 * - createdAt
 * - updatedAt
 */
export async function addCitizenReportToFirestore(
  reportInput: {
    reportId?: string;
    userId?: string;
    reporterName?: string;
    reporterEmail?: string;
    reporter_name?: string;
    reporter_email?: string;
    reporter_phone?: string;
    reporter_ward?: string;
    reporter_id?: string;
    issueType?: string;
    issue_type?: string;
    category?: any;
    title?: string;
    problem_statement?: string;
    description: string;
    address?: string;
    location: string;
    latitude: number;
    longitude: number;
    imageUrl?: string;
    image_url?: string;
    priority?: string;
    severity?: string;
    status?: 'Pending' | 'In Progress' | 'Resolved';
    ai_confidence?: number;
    ai_triage_notes?: string;
    assigned_department?: string;
  }
): Promise<string> {
  const currentAuthUser = auth.currentUser;
  const now = new Date().toISOString();
  const generatedReportId = `REP-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const repName = reportInput.reporterName || reportInput.reporter_name || currentAuthUser?.displayName || 'Citizen Resident (Chennai)';
  const repEmail = reportInput.reporterEmail || reportInput.reporter_email || currentAuthUser?.email || 'citizen.chennai@civictwin.gov.in';
  const repUserId = reportInput.userId || currentAuthUser?.uid || `cit-${Date.now()}`;
  const cat = reportInput.category || reportInput.issueType || reportInput.issue_type || 'Road Damage';
  const img = reportInput.imageUrl || reportInput.image_url || '';
  const loc = reportInput.address || reportInput.location || 'Chennai Urban Zone';

  const docPayload = {
    reportId: reportInput.reportId || generatedReportId,
    userId: repUserId,
    reporterName: repName,
    reporterEmail: repEmail,
    reporter_name: repName,
    reporter_email: repEmail,
    reporter_phone: reportInput.reporter_phone || '+91 98401 22910',
    reporter_ward: reportInput.reporter_ward || 'Ward 141 - Central Zone',
    reporter_id: repUserId,
    issueType: cat,
    issue_type: cat,
    category: cat,
    title: reportInput.title || reportInput.problem_statement || `${cat} Report`,
    problem_statement: reportInput.problem_statement || reportInput.title || `${cat} Issue`,
    description: reportInput.description,
    address: loc,
    location: loc,
    latitude: reportInput.latitude,
    longitude: reportInput.longitude,
    imageUrl: img,
    image_url: img,
    priority: reportInput.priority || 'P2',
    severity: reportInput.severity || 'HIGH',
    status: reportInput.status || 'Pending',
    ai_confidence: reportInput.ai_confidence || 92,
    ai_triage_notes: reportInput.ai_triage_notes || 'Automated AI municipal vision triage and classifier',
    assigned_department: reportInput.assigned_department || 'Greater Chennai Corporation (GCC)',
    createdAt: now,
    created_at: now,
    updatedAt: now,
    updated_at: now,
  };

  try {
    const docRef = await addDoc(collection(db, PRIMARY_COLLECTION), docPayload);
    return docRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, PRIMARY_COLLECTION);
    throw err;
  }
}

/**
 * Update report status in Firestore: 'Pending' | 'In Progress' | 'Resolved'
 */
export async function updateCitizenReportStatusInFirestore(
  reportId: string,
  newStatus: 'Pending' | 'In Progress' | 'Resolved',
  adminNotes?: string,
  adminUser?: { name: string; email: string }
): Promise<void> {
  const now = new Date().toISOString();
  try {
    const reportRef = doc(db, PRIMARY_COLLECTION, reportId);
    const updates: Record<string, any> = {
      status: newStatus,
      updatedAt: now,
      updated_at: now,
    };

    if (adminNotes !== undefined && adminNotes !== null) {
      updates.admin_notes = adminNotes;
    }

    if (newStatus === 'Resolved') {
      updates.resolved_at = now;
      updates.resolved_by = adminUser ? `${adminUser.name} (${adminUser.email})` : 'Authorized Administrator';
    } else {
      updates.resolved_at = '';
      updates.resolved_by = '';
    }

    await updateDoc(reportRef, updates);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${PRIMARY_COLLECTION}/${reportId}`);
    throw err;
  }
}

/**
 * Delete a report from Firestore
 */
export async function deleteCitizenReportFromFirestore(reportId: string): Promise<void> {
  try {
    const reportRef = doc(db, PRIMARY_COLLECTION, reportId);
    await deleteDoc(reportRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${PRIMARY_COLLECTION}/${reportId}`);
    throw err;
  }
}

/**
 * Seed initial reports into Firestore 'reports' collection
 */
export async function seedInitialFirestoreReports(): Promise<void> {
  try {
    for (const report of SEED_REPORTS) {
      await addDoc(collection(db, PRIMARY_COLLECTION), {
        ...report,
        updatedAt: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }
  } catch (err) {
    console.warn('Initial Firestore report seed notice:', err);
  }
}
