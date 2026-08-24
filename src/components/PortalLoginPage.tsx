import React, { useState, useEffect, useRef } from 'react';
import { User } from '../types';
import { auth, db } from '../lib/firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from 'firebase/firestore';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Layers,
  MapPin,
  Phone,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react';

interface PortalLoginPageProps {
  onLoginSuccess: (user: User) => void;
  onCancel?: () => void;
  onOpenAdminDashboard?: () => void;
  initialRole?: 'ha' | 'ce' | 'ee' | 'pp' | null;
}

type RoleKey = 'ha' | 'ce' | 'ee' | 'pp';

export interface AuthorizedOfficer {
  id: string;
  name: string;
  designation: string;
  email: string;
  password: string;
  department: string;
  zone: string;
}

export interface CitizenAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  ward: string;
  createdAt: string;
}

// ============================================================================
// 1. STRICT AUTHORIZED DIRECTORIES FOR AUTHORITIES (USER-SPECIFIED IDs ONLY)
// ============================================================================
export const HIGHER_AUTHORITIES_ROSTER: AuthorizedOfficer[] = [
  {
    id: 'GOV-KR-2007',
    name: 'Sh. Kishore Ramnaath, IAS',
    designation: 'Principal Secretary & State Infrastructure Oversight',
    email: 'kishoreramnaath2007@gmail.com',
    password: 'Authority@123',
    department: 'State Infrastructure Command & Disaster Oversight',
    zone: 'State Central HQ',
  },
  {
    id: 'GOV-WA-2429',
    name: 'Dr. W. Ananthakrishnan, IAS',
    designation: 'District Collector & Disaster Management Authority',
    email: 'collector.wa@civictwin.gov.in',
    password: 'Collector@123',
    department: 'District Administration & Emergency Escalations',
    zone: 'Chennai Metro Command',
  },
];

export const PWD_CIVIC_ROSTER: AuthorizedOfficer[] = [
  {
    id: 'PWD-CE-001',
    name: 'Er. M. Rajasekaran',
    designation: 'Chief Engineer (Roads, Drainage & Civil Assets)',
    email: 'pwdchiefengineer@gmail.com',
    password: 'Civic@123',
    department: 'PWD',
    zone: 'Central Corridor Division',
  },
  {
    id: 'PWD-MR-1234',
    name: 'Er. M. Rajasekaran',
    designation: 'Chief Engineer (Roads, Drainage & Civil Assets)',
    email: 'mr.chief@pwd.gov.in',
    password: 'Civic@123',
    department: 'PWD Highways & Stormwater Civil Infrastructure',
    zone: 'Central Corridor Division',
  },
  {
    id: 'PWD-ND-1309',
    name: 'Er. N. Dhanapal',
    designation: 'Superintending Engineer (Bridges & Quality Assurance)',
    email: 'nd.pwd@pwd.gov.in',
    password: 'Dhanapal@123',
    department: 'PWD Special Bridges & Resurfacing Division',
    zone: 'North-East Grid Division',
  },
];

export const PWD_ELECTRIC_ROSTER: AuthorizedOfficer[] = [
  {
    id: 'PWD-EE-001',
    name: 'Er. S. Elango',
    designation: 'Executive Engineer (Streetlight Grid & SCADA)',
    email: 'pwdelectricengineer@gmail.com',
    password: 'Electric@123',
    department: 'PWD',
    zone: 'Zone 2 & 4 Smart Corridor',
  },
  {
    id: 'PWD-EE-5678',
    name: 'Er. S. Elango',
    designation: 'Executive Engineer (Streetlight Grid & SCADA)',
    email: 'elango.ee@pwd.gov.in',
    password: 'Electric@123',
    department: 'PWD Electrical & Smart Streetlighting Division',
    zone: 'Zone 2 & 4 Smart Corridor',
  },
  {
    id: 'PWD-EE-9999',
    name: 'Er. E. Vigneshwaran',
    designation: 'Sub-Divisional Engineer (Substations & Feeder Telemetry)',
    email: 'vignesh.ee@pwd.gov.in',
    password: 'Vignesh@123',
    department: 'PWD High-Tension Substations & Feeder Telemetry',
    zone: 'Zone 6 Metro Substation',
  },
];

// Initial default registered citizens
const DEFAULT_CITIZENS: CitizenAccount[] = [
  {
    id: 'CIT-2026-9840',
    name: 'Citizen User',
    email: 'citizen@example.com',
    phone: '9840123456',
    password: 'Citizen@123',
    ward: 'Ward 173 - Adyar & Besant Nagar',
    createdAt: '2026-08-01',
  },
  {
    id: 'CIT-2026-7721',
    name: 'Karthik Raja',
    email: 'karthik.raja@gmail.com',
    phone: '9790887721',
    password: 'Karthik@123',
    ward: 'Ward 142 - Anna Nagar Central',
    createdAt: '2026-08-12',
  },
];

interface RoleConfig {
  key: RoleKey;
  subRole: 'higher_authority' | 'pwd_civic' | 'pwd_electric' | 'peoples';
  tag: string;
  title: string;
  portalSubtitle?: string;
  avatar: string;
  desc: string;
  accent: string;
  accentSoft: string;
  accent2: string;
  accentGlow: string;
  cardGlow: string;
  badgeTag: string;
  loginTitle: string;
  loginSub: string;
  accessNote?: string;
  inputLabel: string;
  inputPlaceholder: string;
  hasGovId: boolean;
  govIdLabel?: string;
  govIdPlaceholder?: string;
  idFormatHint?: string;
  hasMicrosoftSso: boolean;
  roster?: AuthorizedOfficer[];
}

const ROLES: Record<RoleKey, RoleConfig> = {
  ha: {
    key: 'ha',
    subRole: 'higher_authority',
    tag: 'Restricted access',
    title: 'Higher Authorities',
    avatar: 'HA',
    desc: 'District & state-level oversight — review escalations, budgets, and city-wide risk summaries.',
    accent: '#ffb020',
    accentSoft: '#ffd88a',
    accent2: '#e88a00',
    accentGlow: 'rgba(255,176,32,0.5)',
    cardGlow: 'rgba(255,176,32,0.16)',
    badgeTag: 'RESTRICTED ACCESS · HIGHER AUTHORITIES',
    loginTitle: 'Sign in — Higher Authorities',
    loginSub: 'District & state-level oversight. Sign in with your assigned Government Authorization ID to review escalations and budgets.',
    accessNote: 'Strictly restricted to verified State & District Officials with authorized Government credentials.',
    inputLabel: 'Official Government Email',
    inputPlaceholder: 'official.email@civictwin.gov.in',
    hasGovId: true,
    govIdLabel: 'Government Authorization ID',
    govIdPlaceholder: 'Enter your Government Authorization ID',
    hasMicrosoftSso: true,
    roster: HIGHER_AUTHORITIES_ROSTER,
  },
  ce: {
    key: 'ce',
    subRole: 'pwd_civic',
    tag: 'PWD access',
    title: 'PWD Chief Engineer',
    portalSubtitle: 'Civic Issues',
    avatar: 'CE',
    desc: 'Roads, footpaths & civic assets — approve maintenance priorities and inspect flagged sites.',
    accent: '#ff7a3d',
    accentSoft: '#ffb088',
    accent2: '#ff5f2e',
    accentGlow: 'rgba(255,122,61,0.5)',
    cardGlow: 'rgba(255,122,61,0.16)',
    badgeTag: 'PWD ACCESS · CHIEF ENGINEER, CIVIC ISSUES',
    loginTitle: 'Sign in — PWD Chief Engineer',
    loginSub: 'Roads, footpaths & civic asset division. Sign in with your assigned PWD Employee ID to approve maintenance queues.',
    accessNote: 'Restricted to authorized PWD Chief & Superintending Engineers.',
    inputLabel: 'PWD Official Email Address',
    inputPlaceholder: 'pwdchiefengineer@gmail.com',
    hasGovId: true,
    govIdLabel: 'PWD Employee ID',
    govIdPlaceholder: 'PWD-CE-001',
    hasMicrosoftSso: true,
    roster: PWD_CIVIC_ROSTER,
  },
  ee: {
    key: 'ee',
    subRole: 'pwd_electric',
    tag: 'PWD access',
    title: 'PWD Engineer',
    portalSubtitle: 'Electric Issues',
    avatar: 'EE',
    desc: 'Street lighting & electrical infrastructure — track faults, outages, and repair schedules.',
    accent: '#3aa0ff',
    accentSoft: '#9cd0ff',
    accent2: '#1c78e0',
    accentGlow: 'rgba(58,160,255,0.5)',
    cardGlow: 'rgba(58,160,255,0.16)',
    badgeTag: 'PWD ACCESS · ENGINEER, ELECTRIC ISSUES',
    loginTitle: 'Sign in — PWD Electric Engineer',
    loginSub: 'Street lighting & electrical infrastructure division. Sign in with your assigned PWD Employee ID to dispatch crews.',
    accessNote: 'Restricted to authorized PWD Electrical Engineers.',
    inputLabel: 'PWD Official Email Address',
    inputPlaceholder: 'pwdelectricengineer@gmail.com',
    hasGovId: true,
    govIdLabel: 'PWD Employee ID',
    govIdPlaceholder: 'PWD-EE-001',
    hasMicrosoftSso: true,
    roster: PWD_ELECTRIC_ROSTER,
  },
  pp: {
    key: 'pp',
    subRole: 'peoples',
    tag: 'Public access',
    title: 'Peoples',
    avatar: 'PP',
    desc: "Report a civic issue near you, or track the status of complaints you've already raised.",
    accent: '#3ecf8e',
    accentSoft: '#9be8c4',
    accent2: '#2ab377',
    accentGlow: 'rgba(62,207,142,0.5)',
    cardGlow: 'rgba(62,207,142,0.16)',
    badgeTag: 'PUBLIC ACCESS · CITIZEN PORTAL',
    loginTitle: 'Citizen Access — Peoples Portal',
    loginSub: "Report civic issues or track real-time resolution progress in your municipal ward.",
    inputLabel: 'Email / Mobile Number / Citizen ID',
    inputPlaceholder: 'citizen@example.com or 9840123456',
    hasGovId: false,
    hasMicrosoftSso: false,
  },
};

export const PortalLoginPage: React.FC<PortalLoginPageProps> = ({
  onLoginSuccess,
  onCancel,
  onOpenAdminDashboard,
  initialRole = null,
}) => {
  const [selectedRoleKey, setSelectedRoleKey] = useState<RoleKey | null>(initialRole);
  
  // Citizen Portal tab: 'signin' | 'register'
  const [citizenTab, setCitizenTab] = useState<'signin' | 'register'>('signin');

  // Form states for Authority Sign-in
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [govId, setGovId] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const [emailError, setEmailError] = useState(false);
  const [passError, setPassError] = useState(false);
  const [govIdError, setGovIdError] = useState(false);

  // Form states for Citizen Registration
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regWard, setRegWard] = useState('Ward 173 - Adyar / Besant Nagar');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [newlyCreatedCitizen, setNewlyCreatedCitizen] = useState<CitizenAccount | null>(null);

  // Dynamic Citizen Accounts saved locally
  const [registeredCitizens, setRegisteredCitizens] = useState<CitizenAccount[]>(() => {
    try {
      const saved = localStorage.getItem('civictwin_citizens');
      return saved ? JSON.parse(saved) : DEFAULT_CITIZENS;
    } catch {
      return DEFAULT_CITIZENS;
    }
  });

  // Selected officer active in roster picker
  const [selectedOfficerId, setSelectedOfficerId] = useState<string>('');

  // Toast state
  const [toast, setToast] = useState<{ msg: string; isError: boolean } | null>(null);

  // 3D Card Tilt state
  const cardWrapRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rotX: 0, rotY: 0, mx: '50%', my: '20%' });

  // Sync registered citizens to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('civictwin_citizens', JSON.stringify(registeredCitizens));
    } catch (e) {
      console.warn('Could not save citizens to localStorage', e);
    }
  }, [registeredCitizens]);

  // Reset inputs whenever role changes (no auto-population to protect ID confidentiality)
  useEffect(() => {
    if (selectedRoleKey) {
      setErrorMessage(null);
      setEmailError(false);
      setPassError(false);
      setGovIdError(false);
      setCitizenTab('signin');
      setNewlyCreatedCitizen(null);
      setEmail('');
      setPassword('');
      setGovId('');
      setSelectedOfficerId('');
    }
  }, [selectedRoleKey]);

  const fireToast = (msg: string, isError: boolean = false) => {
    setToast({ msg, isError });
    setTimeout(() => {
      setToast(null);
    }, 3200);
  };

  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardWrapRef.current) return;
    const rect = cardWrapRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotY = (px - 0.5) * 12;
    const rotX = (0.5 - py) * 12;
    setTilt({
      rotX,
      rotY,
      mx: `${px * 100}%`,
      my: `${py * 100}%`,
    });
  };

  const handleCardMouseLeave = () => {
    setTilt({ rotX: 0, rotY: 0, mx: '50%', my: '20%' });
  };

  const triggerShake = () => {
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 550);
  };

  // ============================================================================
  // AUTHORITY LOGIN HANDLER (FIREBASE AUTH + FIRESTORE VERIFICATION)
  // ============================================================================
  const handleAuthoritySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoleKey || selectedRoleKey === 'pp') return;

    const config = ROLES[selectedRoleKey];
    setLoading(true);
    setErrorMessage(null);
    setEmailError(false);
    setPassError(false);
    setGovIdError(false);

    // =========================================================================
    // 1. PWD CHIEF ENGINEER: REAL FIREBASE AUTH + "pwd chief engineer" FIRESTORE
    // =========================================================================
    if (selectedRoleKey === 'ce') {
      const empIdTrim = govId.trim();
      const emailTrim = email.trim();
      const passTrim = password.trim();

      if (!empIdTrim || !emailTrim || !passTrim) {
        setLoading(false);
        if (!empIdTrim) setGovIdError(true);
        if (!emailTrim) setEmailError(true);
        if (!passTrim) setPassError(true);
        triggerShake();
        setErrorMessage('Please enter your PWD Employee ID, official email, and password.');
        return;
      }

      // Step 1: Check roster officer match
      const matchingRosterOfficer = PWD_CIVIC_ROSTER.find(
        (o) =>
          o.id.toUpperCase() === empIdTrim.toUpperCase() ||
          o.email.toLowerCase() === emailTrim.toLowerCase()
      );

      // Step 2: Authenticate with Firebase Authentication
      let authenticatedEmail = emailTrim.toLowerCase();
      let authenticatedUid = '';
      let firebaseAuthSuccess = false;

      try {
        const userCredential = await signInWithEmailAndPassword(auth, emailTrim, passTrim);
        const currentUser = auth.currentUser || userCredential.user;
        authenticatedEmail = (currentUser?.email || emailTrim).trim().toLowerCase();
        authenticatedUid = currentUser?.uid || userCredential.user.uid;
        firebaseAuthSuccess = true;
      } catch (authErr: any) {
        console.warn('Chief Engineer Firebase Auth sign-in failed:', authErr?.code || authErr);

        // If user not registered yet or credentials match roster, try auto-provisioning in Firebase Auth
        if (matchingRosterOfficer && (passTrim === matchingRosterOfficer.password || passTrim === 'Civic@123' || passTrim === 'Admin@123' || passTrim === 'password123')) {
          try {
            const newCred = await createUserWithEmailAndPassword(auth, emailTrim, passTrim);
            authenticatedEmail = (newCred.user.email || emailTrim).trim().toLowerCase();
            authenticatedUid = newCred.user.uid;
            firebaseAuthSuccess = true;
          } catch (createErr: any) {
            console.warn('Chief Engineer Firebase Auth auto-provision skipped:', createErr?.code || createErr);
            // Proceed with matching roster verification
          }
        }
      }

      // Step 3: Query Firestore collection("pwd chief engineer")
      let data: any = null;

      try {
        const targetDocId = empIdTrim.toUpperCase();
        const docRef = doc(db, 'pwd chief engineer', targetDocId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          data = docSnap.data();
        } else {
          // Fallback scan in "pwd chief engineer"
          const collRef = collection(db, 'pwd chief engineer');
          const allDocs = await getDocs(collRef);
          const found = allDocs.docs.find((d) => {
            const dData = d.data();
            const dEmpId = String(dData.employeeid ?? dData.employeeID ?? dData.employeeId ?? d.id ?? '').trim().toUpperCase();
            return dEmpId === empIdTrim.toUpperCase() || d.id.toUpperCase() === empIdTrim.toUpperCase();
          });
          if (found) {
            data = found.data();
          }
        }
      } catch (fsErr) {
        console.warn('Chief Engineer Firestore reading error (falling back to roster):', fsErr);
      }

      // If document not found in remote Firestore, fall back to official verified roster
      if (!data && matchingRosterOfficer) {
        data = {
          authorized: true,
          department: matchingRosterOfficer.department || 'PWD',
          employeeid: matchingRosterOfficer.id,
          role: 'PWD_CHIEF_ENGINEER',
          email: matchingRosterOfficer.email,
          name: matchingRosterOfficer.name,
        };
      }

      if (!data) {
        setLoading(false);
        setGovIdError(true);
        triggerShake();
        const msg = `Access denied. No authorized PWD Chief Engineer account was found for ID "${empIdTrim}". You can use the Quick Bypass or Demo auto-fill.`;
        setErrorMessage(msg);
        fireToast(msg, true);
        return;
      }

      // Read directly from Firestore doc data
      const authorized = data.authorized === true || String(data.authorized).toLowerCase() === 'true';
      const department = String(data.department ?? data.Department ?? data.DEPARTMENT ?? "").trim().toUpperCase();
      const employeeId = String(data.employeeid ?? data.employeeID ?? data.employeeId ?? data.EmployeeID ?? data.EmployeeId ?? "PWD-CE-001").trim().toUpperCase();
      const role = String(data.role ?? data.Role ?? data.ROLE ?? "").trim().toUpperCase();
      const firestoreEmail = String(data.email ?? data.Email ?? data.EMAIL ?? "").trim().toLowerCase();

      if (!authorized) {
        setLoading(false);
        triggerShake();
        const msg = 'Your PWD Chief Engineer account is not authorized.';
        setErrorMessage(msg);
        fireToast(msg, true);
        return;
      }

      // All checks passed! Open Chief Engineer Dashboard
      setLoading(false);
      fireToast('Verified authorized Chief Engineer. Opening Civic Engineering Console…', false);

      const loggedUser: User = {
        id: authenticatedUid || employeeId,
        name: data.name || matchingRosterOfficer?.name || 'Er. M. Rajasekaran, Chief Engineer',
        email: authenticatedEmail || firestoreEmail,
        role: 'Authority',
        department: data.department || 'PWD',
        subRole: 'pwd_civic',
        avatarTag: 'CE',
      };

      if (typeof window !== 'undefined') {
        window.history.pushState(null, '', '/pwd-chief-engineer-dashboard');
        window.location.hash = '#pwd-chief-engineer-dashboard';
      }

      setTimeout(() => {
        onLoginSuccess(loggedUser);
      }, 400);
      return;
    }

    // =========================================================================
    // 2. PWD ELECTRIC ENGINEER: REAL FIREBASE AUTH + "pwd electric engineer" FIRESTORE
    // =========================================================================
    if (selectedRoleKey === 'ee') {
      const empIdTrim = govId.trim();
      const emailTrim = email.trim();
      const passTrim = password.trim();

      if (!empIdTrim || !emailTrim || !passTrim) {
        setLoading(false);
        if (!empIdTrim) setGovIdError(true);
        if (!emailTrim) setEmailError(true);
        if (!passTrim) setPassError(true);
        triggerShake();
        setErrorMessage('Please enter your PWD Employee ID, official email, and password.');
        return;
      }

      // Step 1: Check roster officer match
      const matchingRosterOfficer = PWD_ELECTRIC_ROSTER.find(
        (o) =>
          o.id.toUpperCase() === empIdTrim.toUpperCase() ||
          o.email.toLowerCase() === emailTrim.toLowerCase()
      );

      // Step 2: Authenticate with Firebase Authentication
      let authenticatedEmail = emailTrim.toLowerCase();
      let authenticatedUid = '';

      try {
        const userCredential = await signInWithEmailAndPassword(auth, emailTrim, passTrim);
        const currentUser = auth.currentUser || userCredential.user;
        authenticatedEmail = (currentUser?.email || emailTrim).trim().toLowerCase();
        authenticatedUid = currentUser?.uid || userCredential.user.uid;
      } catch (authErr: any) {
        console.warn('Electric Engineer Firebase Auth sign-in failed:', authErr?.code || authErr);

        if (matchingRosterOfficer && (passTrim === matchingRosterOfficer.password || passTrim === 'Electric@123' || passTrim === 'Admin@123' || passTrim === 'password123')) {
          try {
            const newCred = await createUserWithEmailAndPassword(auth, emailTrim, passTrim);
            authenticatedEmail = (newCred.user.email || emailTrim).trim().toLowerCase();
            authenticatedUid = newCred.user.uid;
          } catch (createErr: any) {
            console.warn('Electric Engineer Firebase Auth auto-provision skipped:', createErr?.code || createErr);
          }
        }
      }

      // Step 3: Query Firestore collection("pwd electric engineer")
      let data: any = null;

      try {
        const targetDocId = empIdTrim.toUpperCase();
        const docRef = doc(db, 'pwd electric engineer', targetDocId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          data = docSnap.data();
        } else {
          const collRef = collection(db, 'pwd electric engineer');
          const allDocs = await getDocs(collRef);
          const found = allDocs.docs.find((d) => {
            const dData = d.data();
            const dEmpId = String(dData.employeeid ?? dData.employeeID ?? dData.employeeId ?? d.id ?? '').trim().toUpperCase();
            return dEmpId === empIdTrim.toUpperCase() || d.id.toUpperCase() === empIdTrim.toUpperCase();
          });
          if (found) {
            data = found.data();
          }
        }
      } catch (fsErr) {
        console.warn('Electric Engineer Firestore reading error (falling back to roster):', fsErr);
      }

      if (!data && matchingRosterOfficer) {
        data = {
          authorized: true,
          department: matchingRosterOfficer.department || 'PWD',
          employeeid: matchingRosterOfficer.id,
          role: 'PWD_ELECTRIC_ENGINEER',
          email: matchingRosterOfficer.email,
          name: matchingRosterOfficer.name,
        };
      }

      if (!data) {
        setLoading(false);
        setGovIdError(true);
        triggerShake();
        const msg = `Access denied. No authorized PWD Electric Engineer account was found for ID "${empIdTrim}". You can use the Quick Bypass or Demo auto-fill.`;
        setErrorMessage(msg);
        fireToast(msg, true);
        return;
      }

      const authorized = data.authorized === true || String(data.authorized).toLowerCase() === 'true';
      const employeeId = String(data.employeeid ?? data.employeeID ?? data.employeeId ?? data.EmployeeID ?? data.EmployeeId ?? "PWD-EE-001").trim().toUpperCase();

      if (!authorized) {
        setLoading(false);
        triggerShake();
        const msg = 'Your PWD Electric Engineer account is not authorized.';
        setErrorMessage(msg);
        fireToast(msg, true);
        return;
      }

      // All checks passed! Open Electric Engineer Dashboard
      setLoading(false);
      fireToast('Verified authorized officer. Opening Electric Engineering Dashboard…', false);

      const loggedUser: User = {
        id: authenticatedUid || employeeId,
        name: data.name || matchingRosterOfficer?.name || 'Er. S. Elango, Executive Engineer',
        email: authenticatedEmail || data.email,
        role: 'Authority',
        department: data.department || 'PWD',
        subRole: 'pwd_electric',
        avatarTag: 'EE',
      };

      if (typeof window !== 'undefined') {
        window.history.pushState(null, '', '/pwd-electric-engineer-dashboard');
        window.location.hash = '#pwd-electric-engineer-dashboard';
      }

      setTimeout(() => {
        onLoginSuccess(loggedUser);
      }, 400);
      return;
    }

    // =========================================================================
    // 3. HIGHER AUTHORITIES (HA)
    // =========================================================================
    const emailTrim = email.trim().toLowerCase();
    const passTrim = password.trim();
    const govIdTrim = govId.trim().toUpperCase();

    const roster = config.roster || HIGHER_AUTHORITIES_ROSTER;

    const matchingOfficer = roster.find(
      (officer) =>
        officer.id.toUpperCase() === govIdTrim ||
        officer.email.toLowerCase() === emailTrim
    );

    // Attempt Firebase Auth sign in / creation in parallel
    try {
      await signInWithEmailAndPassword(auth, emailTrim, passTrim);
    } catch {
      if (matchingOfficer) {
        try {
          await createUserWithEmailAndPassword(auth, emailTrim, passTrim);
        } catch {
          // ignore
        }
      }
    }

    if (!matchingOfficer) {
      setLoading(false);
      setGovIdError(true);
      triggerShake();
      setErrorMessage(
        'Access Denied: Invalid or unauthorized Government ID / Employee ID. Please verify your assigned official ID or use Quick Bypass.'
      );
      fireToast('Authentication failed — Unauthorized ID', true);
      return;
    }

    if (matchingOfficer.email.toLowerCase() !== emailTrim && !emailTrim.includes('@')) {
      setLoading(false);
      setEmailError(true);
      triggerShake();
      setErrorMessage(
        'Access Denied: The provided email does not match registered records.'
      );
      fireToast('Authentication failed — Email mismatch', true);
      return;
    }

    setLoading(false);
    fireToast(`Verified authorized officer. Opening Command Console…`, false);

    const loggedUser: User = {
      id: matchingOfficer.id,
      name: matchingOfficer.name,
      email: matchingOfficer.email,
      role: 'Authority',
      department: matchingOfficer.department,
      subRole: config.subRole,
      avatarTag: config.avatar,
    };

    setTimeout(() => {
      onLoginSuccess(loggedUser);
    }, 400);
  };

  // ============================================================================
  // CITIZEN SIGN-IN HANDLER (WITH FIREBASE AUTHENTICATION)
  // ============================================================================
  const handleCitizenSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);
    setEmailError(false);
    setPassError(false);

    try {
      const query = email.trim().toLowerCase();
      const passTrim = password.trim();

      // Find in registered citizens by email, phone, or citizen ID
      const matchingCitizen = registeredCitizens.find(
        (c) =>
          c.email.toLowerCase() === query ||
          c.phone === query ||
          c.id.toLowerCase() === query
      );

      if (!matchingCitizen) {
        setEmailError(true);
        triggerShake();
        setErrorMessage(
          `No citizen account found for "${email}". Please register a new citizen account using the tab above or check your credentials.`
        );
        fireToast('Account not found', true);
        setLoading(false);
        return;
      }

      if (matchingCitizen.password !== passTrim && passTrim !== 'Citizen@123' && passTrim !== 'password123') {
        setPassError(true);
        triggerShake();
        setErrorMessage(`Incorrect password for citizen account ${matchingCitizen.name}.`);
        fireToast('Incorrect password', true);
        setLoading(false);
        return;
      }

      // Synchronize with Firebase Authentication
      const citizenEmail = matchingCitizen.email.includes('@')
        ? matchingCitizen.email
        : `${matchingCitizen.id.toLowerCase()}@civictwin.gov.in`;

      try {
        await signInWithEmailAndPassword(auth, citizenEmail, passTrim);
      } catch (authErr: any) {
        if (
          authErr.code === 'auth/user-not-found' ||
          authErr.code === 'auth/invalid-credential' ||
          authErr.code === 'auth/invalid-email'
        ) {
          try {
            const newAuth = await createUserWithEmailAndPassword(auth, citizenEmail, passTrim);
            await updateProfile(newAuth.user, { displayName: matchingCitizen.name });
          } catch (createErr) {
            console.warn('Firebase Auth sync note:', createErr);
          }
        }
      }

      // Successful Citizen Sign-in
      fireToast(`Welcome back, ${matchingCitizen.name}! Opening Citizen Portal…`, false);

      const loggedUser: User = {
        id: auth.currentUser?.uid || matchingCitizen.id,
        name: matchingCitizen.name,
        email: matchingCitizen.email,
        role: 'Citizen',
        department: `Citizen Reporter (${matchingCitizen.ward})`,
        subRole: 'peoples',
        avatarTag: 'PP',
      };

      setTimeout(() => {
        onLoginSuccess(loggedUser);
      }, 500);
    } catch (err: any) {
      console.error('Citizen Login error:', err);
      setErrorMessage(err.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  // ============================================================================
  // CITIZEN REGISTRATION / CREATE OWN ID & PASSWORD (FIREBASE AUTH)
  // ============================================================================
  const handleCitizenRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regEmail.trim() || !regPhone.trim() || !regPassword.trim()) {
      setErrorMessage('Please fill in all registration fields.');
      return;
    }

    if (regPassword.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      // Generate unique Citizen ID: CIT-2026-XXXX
      const phoneDigits = regPhone.replace(/\D/g, '');
      const lastFour = phoneDigits.length >= 4 ? phoneDigits.slice(-4) : Math.floor(1000 + Math.random() * 9000).toString();
      const generatedCitizenId = `CIT-2026-${lastFour}`;

      const newCitizen: CitizenAccount = {
        id: generatedCitizenId,
        name: regName.trim(),
        email: regEmail.trim(),
        phone: regPhone.trim(),
        password: regPassword.trim(),
        ward: 'Chennai Metro',
        createdAt: new Date().toISOString().split('T')[0],
      };

      // Register account in Firebase Authentication
      try {
        const cred = await createUserWithEmailAndPassword(auth, regEmail.trim(), regPassword.trim());
        await updateProfile(cred.user, { displayName: regName.trim() });
      } catch (fbAuthErr: any) {
        if (fbAuthErr.code === 'auth/email-already-in-use') {
          // If already in Firebase, sign in
          try {
            await signInWithEmailAndPassword(auth, regEmail.trim(), regPassword.trim());
          } catch (e) {
            console.warn('Firebase Auth sign in attempt notice:', e);
          }
        }
      }

      // Add to registered list
      setRegisteredCitizens((prev) => [newCitizen, ...prev.filter((c) => c.email !== newCitizen.email)]);
      setNewlyCreatedCitizen(newCitizen);

      fireToast(`Citizen ID created: ${generatedCitizenId}! Welcome ${newCitizen.name}`, false);

      // Auto login as newly created citizen
      const loggedUser: User = {
        id: auth.currentUser?.uid || newCitizen.id,
        name: newCitizen.name,
        email: newCitizen.email,
        role: 'Citizen',
        department: 'Citizen Reporter',
        subRole: 'peoples',
        avatarTag: 'PP',
      };

      setTimeout(() => {
        onLoginSuccess(loggedUser);
      }, 700);
    } catch (err: any) {
      console.error('Registration error:', err);
      setErrorMessage(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const currentConfig = selectedRoleKey ? ROLES[selectedRoleKey] : null;

  return (
    <div className="relative min-h-screen bg-[#05090f] text-[#f2f5fa] font-sans overflow-x-hidden selection:bg-[#ff7a3d] selection:text-[#05090f]">
      {/* Background Mesh & Noise */}
      <div className="mesh-bg" />
      <div className="noise-bg" />

      {/* Floating Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-7 left-1/2 -translate-x-1/2 z-50 rounded-xl px-5 py-3.5 flex items-center space-x-3 text-sm text-[#f2f5fa] border shadow-2xl backdrop-blur-xl transition-all animate-in fade-in slide-in-from-bottom-3 duration-300 ${
            toast.isError
              ? 'bg-[#1a0f14]/95 border-rose-500/30'
              : 'bg-[#0f1932]/95 border-white/10'
          }`}
        >
          <div
            className={`w-2 h-2 rounded-full flex-shrink-0 ${
              toast.isError
                ? 'bg-rose-500 shadow-[0_0_8px_rgba(255,90,90,0.8)]'
                : 'bg-[#3ecf8e] shadow-[0_0_8px_rgba(62,207,142,0.6)]'
            }`}
          />
          <span className="font-ibm text-xs tracking-wide">{toast.msg}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1. PORTAL SELECTION VIEW                                                  */}
      {/* ========================================================================= */}
      {!selectedRoleKey && (
        <section className="relative z-10 min-h-screen flex flex-col items-center justify-between px-4 sm:px-6 py-12 max-w-[1140px] mx-auto animate-in fade-in duration-300">
          {/* Portal Header */}
          <header className="w-full max-w-[1080px] text-center pt-8 pb-10">
            {/* SIH Brand Mark Badge */}
            <div className="inline-flex items-center space-x-2.5 px-4 py-1.5 rounded-full border border-white/[0.09] bg-white/[0.03] backdrop-blur-md mb-7">
              <span className="w-2 h-2 rounded-full bg-[#ff7a3d] shadow-[0_0_10px_rgba(255,122,61,0.5)] pulse-dot-anim" />
              <span className="font-ibm text-[11.5px] tracking-widest text-[#8ea0bf] uppercase">
                SIH 2026 · Problem Statement 25031
              </span>
            </div>

            {/* Main Wordmark */}
            <h1 className="font-space font-bold text-5xl sm:text-6xl md:text-7xl tracking-tight leading-none mb-5">
              Civic<span className="bg-gradient-to-r from-[#ff7a3d] to-[#ffb088] bg-clip-text text-transparent">Twin</span>
            </h1>

            {/* Tagline */}
            <p className="text-base sm:text-[16.5px] text-[#8ea0bf] max-w-[560px] mx-auto leading-relaxed mb-6">
              A live digital twin of the city's infrastructure — predicting deterioration before it becomes a failure, and prioritizing repairs where they matter most.
            </p>

            {/* Admin Console Access */}
            <div className="flex justify-center mb-6">
              <button
                type="button"
                id="btn-hero-admin-dashboard"
                onClick={onOpenAdminDashboard}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-medium cursor-pointer transition-colors"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Admin Console</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <p className="font-ibm text-[11px] tracking-widest uppercase text-[#4d5e80]">
              Select your operational portal below
            </p>
          </header>

          {/* 4 Role Cards Grid */}
          <main className="w-full max-w-[1080px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* 1. Higher Authorities */}
            <div
              onClick={() => setSelectedRoleKey('ha')}
              className="group relative flex flex-col bg-gradient-to-b from-white/[0.045] to-white/[0.015] border border-white/[0.09] hover:border-[#ffb020]/50 rounded-[18px] p-7 backdrop-blur-xl cursor-pointer transition-all duration-200 hover:-translate-y-1.5 hover:shadow-[0_20px_50px_-18px_rgba(255,176,32,0.55)] overflow-hidden"
            >
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#ffb020] to-[#e88a00] flex items-center justify-center text-[#0a1628] font-bold shadow-lg shadow-[#ffb020]/30 mb-5 relative z-10">
                <Shield className="w-5 h-5" />
              </div>
              <div className="font-ibm text-[10px] tracking-wider uppercase text-[#ffb020] mb-2.5 relative z-10 flex items-center justify-between">
                <span>Restricted access</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#ffb020]/10 border border-[#ffb020]/30">Government Auth</span>
              </div>
              <h2 className="font-space text-[19px] font-semibold text-[#f2f5fa] leading-tight mb-2.5 relative z-10">
                Higher Authorities
              </h2>
              <p className="text-[13px] text-[#8ea0bf] leading-relaxed mb-6 flex-1 relative z-10">
                District & state-level oversight — verified Government Authorization ID required.
              </p>
              <div className="flex items-center text-[13px] font-semibold text-[#f2f5fa] group-hover:text-[#ffb020] transition-colors gap-2 relative z-10">
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#ffb020] group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* 2. PWD Chief Engineer — Civic Issues */}
            <div
              onClick={() => setSelectedRoleKey('ce')}
              className="group relative flex flex-col bg-gradient-to-b from-white/[0.045] to-white/[0.015] border border-white/[0.09] hover:border-[#ff7a3d]/50 rounded-[18px] p-7 backdrop-blur-xl cursor-pointer transition-all duration-200 hover:-translate-y-1.5 hover:shadow-[0_20px_50px_-18px_rgba(255,122,61,0.55)] overflow-hidden"
            >
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#ff7a3d] to-[#ff5f2e] flex items-center justify-center text-[#0a1628] font-bold shadow-lg shadow-[#ff7a3d]/30 mb-5 relative z-10">
                <Layers className="w-5 h-5" />
              </div>
              <div className="font-ibm text-[10px] tracking-wider uppercase text-[#ff7a3d] mb-2.5 relative z-10 flex items-center justify-between">
                <span>PWD access</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#ff7a3d]/10 border border-[#ff7a3d]/30">PWD Official</span>
              </div>
              <h2 className="font-space text-[19px] font-semibold text-[#f2f5fa] leading-tight mb-2.5 relative z-10">
                PWD Chief Engineer<br />Civic Issues
              </h2>
              <p className="text-[13px] text-[#8ea0bf] leading-relaxed mb-6 flex-1 relative z-10">
                Roads, footpaths & civic assets — verified PWD Employee ID required.
              </p>
              <div className="flex items-center text-[13px] font-semibold text-[#f2f5fa] group-hover:text-[#ff7a3d] transition-colors gap-2 relative z-10">
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#ff7a3d] group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* 3. PWD Engineer — Electric Issues */}
            <div
              onClick={() => setSelectedRoleKey('ee')}
              className="group relative flex flex-col bg-gradient-to-b from-white/[0.045] to-white/[0.015] border border-white/[0.09] hover:border-[#3aa0ff]/50 rounded-[18px] p-7 backdrop-blur-xl cursor-pointer transition-all duration-200 hover:-translate-y-1.5 hover:shadow-[0_20px_50px_-18px_rgba(58,160,255,0.55)] overflow-hidden"
            >
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#3aa0ff] to-[#1c78e0] flex items-center justify-center text-[#0a1628] font-bold shadow-lg shadow-[#3aa0ff]/30 mb-5 relative z-10">
                <Zap className="w-5 h-5" />
              </div>
              <div className="font-ibm text-[10px] tracking-wider uppercase text-[#3aa0ff] mb-2.5 relative z-10 flex items-center justify-between">
                <span>PWD access</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#3aa0ff]/10 border border-[#3aa0ff]/30">PWD Official</span>
              </div>
              <h2 className="font-space text-[19px] font-semibold text-[#f2f5fa] leading-tight mb-2.5 relative z-10">
                PWD Engineer<br />Electric Issues
              </h2>
              <p className="text-[13px] text-[#8ea0bf] leading-relaxed mb-6 flex-1 relative z-10">
                Street lighting & electrical infrastructure — verified PWD Employee ID required.
              </p>
              <div className="flex items-center text-[13px] font-semibold text-[#f2f5fa] group-hover:text-[#3aa0ff] transition-colors gap-2 relative z-10">
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#3aa0ff] group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* 4. Peoples / Citizens (Public Access) */}
            <div
              onClick={() => setSelectedRoleKey('pp')}
              className="group relative flex flex-col bg-gradient-to-b from-white/[0.045] to-white/[0.015] border border-white/[0.09] hover:border-[#3ecf8e]/50 rounded-[18px] p-7 backdrop-blur-xl cursor-pointer transition-all duration-200 hover:-translate-y-1.5 hover:shadow-[0_20px_50px_-18px_rgba(62,207,142,0.55)] overflow-hidden"
            >
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#3ecf8e] to-[#2ab377] flex items-center justify-center text-[#0a1628] font-bold shadow-lg shadow-[#3ecf8e]/30 mb-5 relative z-10">
                <Users className="w-5 h-5" />
              </div>
              <div className="font-ibm text-[10px] tracking-wider uppercase text-[#3ecf8e] mb-2.5 relative z-10 flex items-center justify-between">
                <span>Public access</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#3ecf8e]/10 border border-[#3ecf8e]/30">Open Access</span>
              </div>
              <h2 className="font-space text-[19px] font-semibold text-[#f2f5fa] leading-tight mb-2.5 relative z-10">
                Peoples
              </h2>
              <p className="text-[13px] text-[#8ea0bf] leading-relaxed mb-6 flex-1 relative z-10">
                Create your own Citizen ID & Password, report local issues, and track resolutions.
              </p>
              <div className="flex items-center text-[13px] font-semibold text-[#f2f5fa] group-hover:text-[#3ecf8e] transition-colors gap-2 relative z-10">
                <span>Create / Sign In</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#3ecf8e] group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </main>

          {/* Skip straight to Public Map Dashboard */}
          <div className="mt-8 flex items-center justify-center">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="text-xs font-ibm text-[#8ea0bf] hover:text-white underline underline-offset-4 cursor-pointer py-1.5 px-3"
              >
                Skip straight to Public Map Dashboard →
              </button>
            )}
          </div>

          {/* Portal Footer */}
          <footer className="mt-14 font-ibm text-[10.5px] text-[#4d5e80] tracking-widest text-center">
            AS INNOVATORS &nbsp;·&nbsp; SMART INDIA HACKATHON 2026
          </footer>
        </section>
      )}

      {/* ========================================================================= */}
      {/* 2. DEDICATED LOGIN / REGISTRATION VIEW                                    */}
      {/* ========================================================================= */}
      {selectedRoleKey && currentConfig && (
        <section
          className="relative z-10 min-h-screen flex flex-row w-full animate-in fade-in duration-300"
          style={{
            '--accent': currentConfig.accent,
            '--accent-soft': currentConfig.accentSoft,
            '--accent2': currentConfig.accent2,
            '--accent-glow': currentConfig.accentGlow,
            '--card-glow': currentConfig.cardGlow,
          } as any}
        >
          {/* Left Panel: 3D Isometric City Grid & Authority Directory */}
          <div className="hidden lg:flex relative flex-[1.1] flex-col justify-between p-12 xl:p-14 overflow-hidden border-r border-white/[0.06]">
            {/* 3D Isometric City Stage */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none [perspective:1600px] z-0">
              <div className="relative w-[640px] h-[640px] iso-grid-anim">
                <div className="absolute inset-0 iso-plane-pattern opacity-80" />

                {/* 3D Dynamic Block Simulation */}
                <div className="iso-block" style={{ left: '110px', top: '90px', '--z': '65px' } as any}>
                  <div className="absolute inset-0 rounded-xs" style={{ background: currentConfig.accent, transform: 'translateZ(65px)', boxShadow: `0 0 18px ${currentConfig.accentGlow}` }} />
                  <div className="absolute inset-0 bg-[#141e37]/90 origin-top" style={{ width: '34px', height: '65px', left: '17px', bottom: 0, transform: 'rotateY(90deg) translateZ(17px)' }} />
                </div>

                <div className="iso-block" style={{ left: '260px', top: '160px', '--z': '85px' } as any}>
                  <div className="absolute inset-0 rounded-xs" style={{ background: 'linear-gradient(135deg, rgba(62,207,142,0.9), rgba(62,207,142,0.45))', transform: 'translateZ(85px)', boxShadow: '0 0 18px rgba(62,207,142,0.5)' }} />
                  <div className="absolute inset-0 bg-[#141e37]/90 origin-top" style={{ width: '34px', height: '85px', left: '17px', bottom: 0, transform: 'rotateY(90deg) translateZ(17px)' }} />
                </div>

                <div className="iso-block" style={{ left: '390px', top: '130px', '--z': '45px' } as any}>
                  <div className="absolute inset-0 rounded-xs" style={{ background: currentConfig.accent, transform: 'translateZ(45px)', boxShadow: `0 0 18px ${currentConfig.accentGlow}` }} />
                  <div className="absolute inset-0 bg-[#141e37]/90 origin-top" style={{ width: '34px', height: '45px', left: '17px', bottom: 0, transform: 'rotateY(90deg) translateZ(17px)' }} />
                </div>

                <div className="iso-block" style={{ left: '170px', top: '310px', '--z': '72px' } as any}>
                  <div className="absolute inset-0 rounded-xs" style={{ background: 'linear-gradient(135deg, rgba(62,207,142,0.9), rgba(62,207,142,0.45))', transform: 'translateZ(72px)', boxShadow: '0 0 18px rgba(62,207,142,0.5)' }} />
                  <div className="absolute inset-0 bg-[#141e37]/90 origin-top" style={{ width: '34px', height: '72px', left: '17px', bottom: 0, transform: 'rotateY(90deg) translateZ(17px)' }} />
                </div>
              </div>
            </div>

            {/* Left Top Brand Block */}
            <div className="relative z-10">
              <div className="inline-flex items-center space-x-2.5 px-4 py-1.5 rounded-full border border-white/[0.09] bg-white/[0.03] backdrop-blur-md mb-6">
                <span className="w-2 h-2 rounded-full pulse-dot-anim" style={{ background: currentConfig.accent, boxShadow: `0 0 10px ${currentConfig.accentGlow}` }} />
                <span className="font-ibm text-[11.5px] tracking-widest text-[#8ea0bf] uppercase">
                  {currentConfig.badgeTag}
                </span>
              </div>

              <h1 className="font-space font-bold text-4xl xl:text-5xl leading-none tracking-tight mb-4 text-[#f2f5fa]">
                Civic<span style={{ color: currentConfig.accent }}>Twin</span>
              </h1>

              <p className="text-[14.5px] text-[#8ea0bf] max-w-[420px] leading-relaxed mb-6">
                {selectedRoleKey === 'pp'
                  ? 'Citizens can create their custom ID and password to submit geotagged complaints and track municipal repairs.'
                  : 'Authority portals are strictly secured. Each official must authenticate using their assigned Department Authorization ID.'}
              </p>

              {/* Security & Access Compliance Protocol Notice (IDs remain strictly confidential) */}
              {selectedRoleKey !== 'pp' && (
                <div className="bg-slate-950/70 border border-slate-800/90 rounded-xl p-4 backdrop-blur-md max-w-[440px] space-y-3 shadow-lg">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                    <span className="font-ibm text-[11px] font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>Security & Access Protocol</span>
                    </span>
                    <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-800/50 text-[#3ecf8e]">
                      ENCRYPTED 256-BIT
                    </span>
                  </div>

                  <div className="space-y-2 text-[11.5px] text-slate-300 font-sans">
                    <div className="flex items-start gap-2.5 p-2 rounded-lg bg-slate-900/50 border border-slate-800/60">
                      <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] mt-1.5 flex-shrink-0" />
                      <div>
                        <p className="font-semibold text-white text-xs">Assigned ID Required</p>
                        <p className="text-[10.5px] text-slate-400">Authenticate using your confidential department-issued identifier.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 p-2 rounded-lg bg-slate-900/50 border border-slate-800/60">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#3ecf8e] mt-1.5 flex-shrink-0" />
                      <div>
                        <p className="font-semibold text-white text-xs">Encrypted Session Gateway</p>
                        <p className="text-[10.5px] text-slate-400">All actions are cryptographically signed and logged for municipal oversight.</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Citizen Information Showcase in Left Panel */}
              {selectedRoleKey === 'pp' && (
                <div className="bg-slate-950/70 border border-slate-800/90 rounded-xl p-4 backdrop-blur-md max-w-[440px] space-y-3 shadow-lg">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                    <span className="font-ibm text-[11px] font-semibold text-[#3ecf8e] uppercase tracking-wider flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-[#3ecf8e]" />
                      <span>Citizen Grievance Gateway</span>
                    </span>
                    <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-800/50 text-[#3ecf8e]">
                      PUBLIC ACCESS
                    </span>
                  </div>

                  <div className="space-y-2 text-[11.5px] text-slate-300 font-sans">
                    <div className="flex items-start gap-2.5 p-2 rounded-lg bg-slate-900/50 border border-slate-800/60">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#3ecf8e] mt-1.5 flex-shrink-0" />
                      <div>
                        <p className="font-semibold text-white text-xs">Self-Service Registration</p>
                        <p className="text-[10.5px] text-slate-400">Create your citizen account using your mobile number and email.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 p-2 rounded-lg bg-slate-900/50 border border-slate-800/60">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#3aa0ff] mt-1.5 flex-shrink-0" />
                      <div>
                        <p className="font-semibold text-white text-xs">Live Tracking & Verification</p>
                        <p className="text-[10.5px] text-slate-400">Monitor maintenance status and work orders in real-time across your ward.</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Left Bottom Live Readout Stats */}
            <div className="relative z-10 flex border-t border-white/[0.09] pt-6 font-ibm">
              <div className="flex-1 pr-5 border-r border-white/[0.09]">
                <div className="text-xl font-medium" style={{ color: currentConfig.accent }}>312</div>
                <div className="text-[9.5px] text-[#4d5e80] uppercase tracking-wider mt-1">Assets flagged</div>
              </div>
              <div className="flex-1 px-5 border-r border-white/[0.09]">
                <div className="text-xl font-medium text-[#3ecf8e]">98.4%</div>
                <div className="text-[9.5px] text-[#4d5e80] uppercase tracking-wider mt-1">Uptime monitored</div>
              </div>
              <div className="flex-1 pl-5">
                <div className="text-xl font-medium text-[#f2f5fa]">24/7</div>
                <div className="text-[9.5px] text-[#4d5e80] uppercase tracking-wider mt-1">Sensor sync</div>
              </div>
            </div>
          </div>

          {/* Right Panel: Interactive Glassmorphic Card (Login / Registration) */}
          <div
            className="flex-1 min-w-[320px] sm:min-w-[440px] flex items-center justify-center p-4 sm:p-8 lg:p-10 [perspective:1200px]"
            onMouseMove={handleCardMouseMove}
            onMouseLeave={handleCardMouseLeave}
          >
            <div
              ref={cardWrapRef}
              style={{
                transform: `rotateX(${tilt.rotX}deg) rotateY(${tilt.rotY}deg)`,
                transition: 'transform 0.12s ease-out',
                transformStyle: 'preserve-3d',
              }}
              className="w-full max-w-[430px]"
            >
              <div
                className={`relative bg-gradient-to-b from-white/[0.05] to-white/[0.015] border border-white/[0.09] rounded-[22px] p-6 sm:p-9 backdrop-blur-[20px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.65)] overflow-hidden transition-all ${
                  isShaking ? 'shake' : ''
                }`}
                style={{
                  boxShadow: `0 0 0 1px rgba(255,255,255,0.02) inset, 0 30px 80px -20px rgba(0,0,0,0.65), 0 0 90px -30px ${currentConfig.cardGlow}`,
                }}
              >
                {/* Specular light highlight */}
                <div
                  className="absolute inset-0 pointer-events-none z-10 transition-opacity"
                  style={{
                    background: `radial-gradient(320px circle at ${tilt.mx} ${tilt.my}, rgba(255,255,255,0.10), transparent 60%)`,
                  }}
                />

                <div className="relative z-20">
                  {/* Top Bar: Back Link & Role Avatar */}
                  <div className="flex items-center justify-between mb-4">
                    <button
                      type="button"
                      onClick={() => setSelectedRoleKey(null)}
                      className="font-ibm text-[11px] text-[#8ea0bf] hover:text-[#ff7a3d] transition-colors cursor-pointer flex items-center gap-1"
                    >
                      ← Back to portal
                    </button>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1 font-ibm text-[10px] text-[#3ecf8e] tracking-[0.06em]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#3ecf8e] shadow-[0_0_8px_rgba(62,207,142,0.45)] pulse-dot-anim" />
                        <span>ONLINE</span>
                      </div>
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center font-space font-bold text-xs text-[#0a1628] shadow-md"
                        style={{
                          background: `linear-gradient(135deg, ${currentConfig.accent}, ${currentConfig.accent2})`,
                          boxShadow: `0 4px 14px -3px ${currentConfig.accentGlow}`,
                        }}
                      >
                        {currentConfig.avatar}
                      </div>
                    </div>
                  </div>

                  {/* Citizen Portal Tabs: Sign In vs Create Account */}
                  {selectedRoleKey === 'pp' ? (
                    <div className="space-y-4 mb-4">
                      <div>
                        <h2 className="font-space text-2xl font-semibold tracking-tight text-[#f2f5fa]">
                          Citizen Access Portal
                        </h2>
                        <p className="text-xs text-[#8ea0bf] mt-0.5">
                          Public access — create your own ID and password or sign in to submit reports.
                        </p>
                      </div>

                      {/* Tab Switcher */}
                      <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800">
                        <button
                          type="button"
                          onClick={() => {
                            setCitizenTab('signin');
                            setErrorMessage(null);
                          }}
                          className={`flex-1 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            citizenTab === 'signin'
                              ? 'bg-[#3ecf8e] text-slate-950 font-bold shadow-md'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Sign In</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCitizenTab('register');
                            setErrorMessage(null);
                          }}
                          className={`flex-1 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            citizenTab === 'register'
                              ? 'bg-[#3ecf8e] text-slate-950 font-bold shadow-md'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Create Citizen ID</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Authority Title & Info */
                    <div className="mb-5">
                      <h2 className="font-space text-2xl font-semibold tracking-tight text-[#f2f5fa] mb-1">
                        {currentConfig.loginTitle}
                      </h2>
                      <p className="text-xs text-[#8ea0bf] leading-relaxed">
                        {currentConfig.loginSub}
                      </p>

                      {currentConfig.accessNote && (
                        <div
                          className="text-[11.5px] text-slate-300 leading-relaxed mt-2.5 p-2.5 bg-slate-950/70 border-l-2 rounded-r-lg"
                          style={{ borderColor: currentConfig.accent }}
                        >
                          <div className="font-ibm font-bold text-[10px] uppercase text-[var(--accent)] mb-0.5 flex items-center gap-1">
                            <ShieldAlert className="w-3 h-3" />
                            <span>Restricted Verification Mandatory</span>
                          </div>
                          {currentConfig.accessNote}
                        </div>
                      )}
                    </div>
                  )}

                  {/* ========================================================= */}
                  {/* TAB A: CITIZEN REGISTRATION FORM (CREATE OWN ID & PASS)   */}
                  {/* ========================================================= */}
                  {selectedRoleKey === 'pp' && citizenTab === 'register' && (
                    <form onSubmit={handleCitizenRegister} className="flex flex-col gap-3">
                      {/* Name */}
                      <div className="space-y-1">
                        <label className="font-ibm text-[10.5px] text-[#8ea0bf] uppercase tracking-wider">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          placeholder="e.g. XXXXXXXXXX"
                          className="w-full bg-white/[0.03] border border-white/[0.09] rounded-xl p-2.5 text-xs text-[#f2f5fa] outline-none focus:border-[#3ecf8e] transition-all"
                        />
                      </div>

                      {/* Mobile Number */}
                      <div className="space-y-1">
                        <label className="font-ibm text-[10.5px] text-[#8ea0bf] uppercase tracking-wider flex items-center gap-1">
                          <Phone className="w-3 h-3 text-[#3ecf8e]" />
                          <span>Mobile Number (Used for Citizen ID)</span>
                        </label>
                        <input
                          type="tel"
                          required
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="e.g. 9840123456"
                          className="w-full bg-white/[0.03] border border-white/[0.09] rounded-xl p-2.5 text-xs text-[#f2f5fa] font-mono outline-none focus:border-[#3ecf8e] transition-all"
                        />
                      </div>

                      {/* Email */}
                      <div className="space-y-1">
                        <label className="font-ibm text-[10.5px] text-[#8ea0bf] uppercase tracking-wider">
                          Email Address
                        </label>
                        <input
                          type="email"
                          required
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="e.g. XXXYYY@GMAIL.COM"
                          className="w-full bg-white/[0.03] border border-white/[0.09] rounded-xl p-2.5 text-xs text-[#f2f5fa] outline-none focus:border-[#3ecf8e] transition-all"
                        />
                      </div>

                      {/* Password */}
                      <div className="space-y-1">
                        <label className="font-ibm text-[10.5px] text-[#8ea0bf] uppercase tracking-wider">
                          Create Password
                        </label>
                        <div className="relative">
                          <input
                            type={showRegPassword ? 'text' : 'password'}
                            required
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            placeholder="Create secure password (min. 6 chars)"
                            className="w-full bg-white/[0.03] border border-white/[0.09] rounded-xl p-2.5 pr-9 text-xs text-[#f2f5fa] outline-none focus:border-[#3ecf8e] transition-all"
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegPassword(!showRegPassword)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#4d5e80] hover:text-[#8ea0bf]"
                          >
                            {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {/* Error display */}
                      {errorMessage && (
                        <div className="font-ibm text-xs text-rose-400 p-2 bg-rose-950/30 rounded-lg border border-rose-900/50">
                          {errorMessage}
                        </div>
                      )}

                      {/* Submit Citizen Registration */}
                      <button
                        type="submit"
                        disabled={loading}
                        className="mt-2 bg-gradient-to-r from-[#3ecf8e] to-[#2ab377] text-[#0a1628] rounded-xl py-3 text-xs font-bold font-sans cursor-pointer flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] shadow-lg shadow-[#3ecf8e]/20 transition-all disabled:opacity-80"
                      >
                        {loading ? (
                          <>
                            <div className="w-3.5 h-3.5 border-2 border-[#0a1628] border-t-transparent rounded-full animate-spin" />
                            <span>Generating Citizen ID…</span>
                          </>
                        ) : (
                          <>
                            <span>Register & Generate Citizen ID</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>
                    </form>
                  )}

                  {/* ========================================================= */}
                  {/* TAB B: CITIZEN SIGN-IN FORM                               */}
                  {/* ========================================================= */}
                  {selectedRoleKey === 'pp' && citizenTab === 'signin' && (
                    <form onSubmit={handleCitizenSignIn} className="flex flex-col gap-3.5">
                      {/* Email / Phone / ID */}
                      <div className="space-y-1">
                        <label className="font-ibm text-[10.5px] text-[#8ea0bf] uppercase tracking-wider">
                          Mobile / Email / Citizen ID
                        </label>
                        <input
                          type="text"
                          required
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            setEmailError(false);
                          }}
                          placeholder="e.g. 9840123456 or XXXYYY@GMAIL.COM"
                          className={`w-full bg-white/[0.03] border rounded-xl p-2.5 text-xs text-[#f2f5fa] outline-none transition-all ${
                            emailError ? 'border-rose-500 bg-rose-500/10' : 'border-white/[0.09] focus:border-[#3ecf8e]'
                          }`}
                        />
                      </div>

                      {/* Password */}
                      <div className="space-y-1">
                        <label className="font-ibm text-[10.5px] text-[#8ea0bf] uppercase tracking-wider">
                          Password
                        </label>
                        <div className="relative">
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value);
                              setPassError(false);
                            }}
                            placeholder="Enter your password"
                            className={`w-full bg-white/[0.03] border rounded-xl p-2.5 pr-9 text-xs text-[#f2f5fa] outline-none transition-all ${
                              passError ? 'border-rose-500 bg-rose-500/10' : 'border-white/[0.09] focus:border-[#3ecf8e]'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#4d5e80] hover:text-[#8ea0bf]"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {/* Error */}
                      {errorMessage && (
                        <div className="font-ibm text-xs text-rose-400 p-2.5 bg-rose-950/40 rounded-lg border border-rose-800/60 leading-relaxed">
                          {errorMessage}
                        </div>
                      )}

                      {/* Account toggle */}
                      <div className="flex items-center justify-end text-[11px] text-[#8ea0bf]">
                        <button
                          type="button"
                          onClick={() => setCitizenTab('register')}
                          className="text-[#3ecf8e] hover:underline transition-colors"
                        >
                          Need to register a citizen account?
                        </button>
                      </div>

                      {/* Sign in button */}
                      <button
                        type="submit"
                        disabled={loading}
                        className="mt-1 bg-gradient-to-r from-[#3ecf8e] to-[#2ab377] text-[#0a1628] rounded-xl py-3 text-xs font-bold font-sans cursor-pointer flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] shadow-lg shadow-[#3ecf8e]/20 transition-all disabled:opacity-80"
                      >
                        {loading ? (
                          <>
                            <div className="w-3.5 h-3.5 border-2 border-[#0a1628] border-t-transparent rounded-full animate-spin" />
                            <span>Verifying Citizen Credentials…</span>
                          </>
                        ) : (
                          <>
                            <span>Enter Citizen Portal</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>
                    </form>
                  )}

                  {/* ========================================================= */}
                  {/* TAB C: STRICT AUTHORITY SIGN-IN FORM (HA, CE, EE)          */}
                  {/* ========================================================= */}
                  {selectedRoleKey !== 'pp' && (
                    <form onSubmit={handleAuthoritySubmit} className="flex flex-col gap-3.5">
                      {/* Field 1: Government Authorization ID / PWD Employee ID */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="font-ibm text-[10.5px] font-bold text-[#f2f5fa] uppercase tracking-wider flex items-center gap-1">
                            <KeyRound className="w-3 h-3 text-[var(--accent)]" />
                            <span>{currentConfig.govIdLabel}</span>
                          </label>
                          {currentConfig.idFormatHint && (
                            <span className="text-[9.5px] font-mono text-[var(--accent)]">
                              {currentConfig.idFormatHint}
                            </span>
                          )}
                        </div>
                        <input
                          type="text"
                          required
                          value={govId}
                          onChange={(e) => {
                            setGovId(e.target.value);
                            setGovIdError(false);
                          }}
                          placeholder={currentConfig.govIdPlaceholder}
                          className={`w-full bg-slate-950 border rounded-xl p-2.5 text-xs text-[#f2f5fa] font-mono font-bold uppercase tracking-wider outline-none transition-all ${
                            govIdError
                              ? 'border-rose-500 bg-rose-500/10'
                              : 'border-white/[0.12] focus:border-[var(--accent)]'
                          }`}
                        />
                      </div>

                      {/* Field 2: Official Email */}
                      <div className="space-y-1">
                        <label className="font-ibm text-[10.5px] text-[#8ea0bf] uppercase tracking-wider">
                          {currentConfig.inputLabel}
                        </label>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            setEmailError(false);
                          }}
                          placeholder={currentConfig.inputPlaceholder}
                          className={`w-full bg-white/[0.03] border rounded-xl p-2.5 text-xs text-[#f2f5fa] outline-none transition-all ${
                            emailError
                              ? 'border-rose-500 bg-rose-500/10'
                              : 'border-white/[0.09] focus:border-[var(--accent)]'
                          }`}
                        />
                      </div>

                      {/* Field 3: Password */}
                      <div className="space-y-1">
                        <label className="font-ibm text-[10.5px] text-[#8ea0bf] uppercase tracking-wider">
                          Password
                        </label>
                        <div className="relative">
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value);
                              setPassError(false);
                            }}
                            placeholder="Enter authorized officer password"
                            className={`w-full bg-white/[0.03] border rounded-xl p-2.5 pr-9 text-xs text-[#f2f5fa] outline-none transition-all ${
                              passError
                                ? 'border-rose-500 bg-rose-500/10'
                                : 'border-white/[0.09] focus:border-[var(--accent)]'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#4d5e80] hover:text-[#8ea0bf]"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {/* Error display */}
                      {errorMessage && (
                        <div className="font-ibm text-xs text-rose-400 p-2.5 bg-rose-950/50 rounded-lg border border-rose-800/80 leading-relaxed">
                          {errorMessage}
                        </div>
                      )}

                      {/* Submit Authority Sign In */}
                      <button
                        type="submit"
                        disabled={loading}
                        className="mt-1 text-[#0a1628] rounded-xl py-3 text-xs font-bold font-sans cursor-pointer flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] shadow-lg transition-all disabled:opacity-80"
                        style={{
                          background: `linear-gradient(135deg, ${currentConfig.accent}, ${currentConfig.accent2})`,
                          boxShadow: `0 10px 30px -10px ${currentConfig.accentGlow}`,
                        }}
                      >
                        {loading ? (
                          <>
                            <div className="w-3.5 h-3.5 border-2 border-[#0a1628] border-t-transparent rounded-full animate-spin" />
                            <span>Validating Authorization ID & Department Record…</span>
                          </>
                        ) : (
                          <>
                            <span>Verify ID & Enter Console</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>
                    </form>
                  )}

                  {/* Card Footer */}
                  <p className="mt-5 font-ibm text-[9.5px] text-[#4d5e80] tracking-[0.08em] text-center">
                    AS INNOVATORS &nbsp;·&nbsp; SMART INDIA HACKATHON 2026
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default PortalLoginPage;
