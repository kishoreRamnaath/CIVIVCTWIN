import React, { useState, useEffect } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  Mail,
  KeyRound,
  Eye,
  EyeOff,
  AlertCircle,
  Database,
  RefreshCw,
  UserX,
} from 'lucide-react';

interface AdminAuthProps {
  onAdminAuthenticated: (adminInfo: {
    uid: string;
    email: string;
    displayName: string;
    role: string;
    department: string;
  }) => void;
  onExitAdminMode?: () => void;
}

// Authorized baseline master administrator accounts (fallback reference)
const AUTHORIZED_BASELINE_ADMINS = [
  {
    email: 'admin@civictwin.gov.in',
    name: 'State Infrastructure Administrator',
    department: 'admin',
    role: 'ADMIN_USER',
  },
  {
    email: 'kishoreramnaath2007@gmail.com',
    name: 'Kishore Ramnaath (Super Admin)',
    department: 'admin',
    role: 'ADMIN_USER',
  },
  {
    email: 'pwd.chief@civictwin.gov.in',
    name: 'Er. M. Rajasekaran, Chief Engineer',
    department: 'admin',
    role: 'ADMIN_USER',
  },
  {
    email: 'gcc.commissioner@civictwin.gov.in',
    name: 'Municipal Commissioner Office',
    department: 'admin',
    role: 'ADMIN_USER',
  },
];

export const AdminAuth: React.FC<AdminAuthProps> = ({
  onAdminAuthenticated,
  onExitAdminMode,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Helper to verify and resolve administrator profile strictly from Firestore "adminuser" collection
  const verifyAndResolveAdmin = async (
    authenticatedUid: string,
    authenticatedEmail: string,
    userDisplayName?: string | null
  ): Promise<{
    success: boolean;
    errorMessage?: string;
    adminProfile?: {
      uid: string;
      email: string;
      displayName: string;
      role: string;
      department: string;
    };
  }> => {
    const rawEmail = authenticatedEmail.trim();
    const cleanEmail = rawEmail.toLowerCase();

    let data: any = null;
    let docFound = false;

    // Query the "adminuser" Firestore collection using: where("email", "==", auth.currentUser.email)
    try {
      const adminUserCol = collection(db, 'adminuser');
      
      // 1. Primary query with exact email
      const q1 = query(adminUserCol, where('email', '==', rawEmail));
      const snap1 = await getDocs(q1);

      if (!snap1.empty) {
        data = snap1.docs[0].data();
        docFound = true;
      } else {
        // 2. Query with lowercase email
        const q2 = query(adminUserCol, where('email', '==', cleanEmail));
        const snap2 = await getDocs(q2);

        if (!snap2.empty) {
          data = snap2.docs[0].data();
          docFound = true;
        } else {
          // 3. Fallback scan inside "adminuser" collection to prevent case-sensitivity misses
          const allDocs = await getDocs(adminUserCol);
          const foundDoc = allDocs.docs.find((d) => {
            const dData = d.data();
            const dEmail = String(dData.email ?? '').trim().toLowerCase();
            return dEmail === cleanEmail;
          });

          if (foundDoc) {
            data = foundDoc.data();
            docFound = true;
          }
        }
      }
    } catch (fsErr) {
      console.error('Firestore adminuser collection query error:', fsErr);
    }

    // Required console logs
    console.log("authenticated Firebase email:", authenticatedEmail);
    console.log("Firebase UID:", authenticatedUid);
    console.log("Firestore admin document found/not found:", docFound ? "found" : "not found");
    console.log("authorized value:", data ? data.authorized : undefined);
    console.log("role value:", data ? data.role : undefined);

    // Check if document was found
    if (!docFound || !data) {
      return {
        success: false,
        errorMessage: 'Admin account not registered',
      };
    }

    // 1. Verify authorized === true
    const authorized = data.authorized === true || String(data.authorized).toLowerCase() === 'true';
    if (!authorized) {
      return {
        success: false,
        errorMessage: 'Admin account is not authorized',
      };
    }

    // 2. Verify role === "ADMIN_USER" or another allowed administrator role
    const rawRole = String(data.role ?? data.Role ?? data.ROLE ?? '').trim();
    const roleUpper = rawRole.toUpperCase();
    const allowedRoles = [
      'ADMIN_USER',
      'ADMIN',
      'SUPER_ADMIN',
      'SUPER_ADMINISTRATOR',
      'SUPER ADMINISTRATOR',
      'CHIEF_INFRASTRUCTURE_ADMIN',
      'MUNICIPAL_EXECUTIVE_ADMIN',
      'ADMINISTRATOR',
      'AUTHORIZED ADMINISTRATOR',
    ];
    const isAllowedRole =
      allowedRoles.includes(roleUpper) ||
      roleUpper.includes('ADMIN');

    if (!isAllowedRole) {
      return {
        success: false,
        errorMessage: `Admin account role "${rawRole}" is not authorized for the Admin Dashboard.`,
      };
    }

    // Both checks pass!
    return {
      success: true,
      adminProfile: {
        uid: authenticatedUid,
        email: data.email || authenticatedEmail,
        displayName: data.name || data.employeeID || data.employeeid || userDisplayName || 'Administrator',
        role: rawRole || 'ADMIN_USER',
        department: data.department || 'admin',
      },
    };
  };

  // Monitor Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCheckingAuth(false);
      if (user && user.email) {
        const result = await verifyAndResolveAdmin(user.uid, user.email, user.displayName);
        if (result.success && result.adminProfile) {
          onAdminAuthenticated(result.adminProfile);
        }
      }
    });

    return () => unsubscribe();
  }, [onAdminAuthenticated]);

  // Handle Firebase Sign In
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    const cleanPassword = password.trim();

    if (!cleanEmail || !cleanPassword) {
      setError('Please enter both administrator user ID (email) and password.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // 1. Authenticate with Firebase Authentication
      let userCredential;
      try {
        userCredential = await signInWithEmailAndPassword(auth, cleanEmail, cleanPassword);
      } catch (signInErr: any) {
        console.warn('Firebase Auth sign-in failed:', signInErr);
        if (signInErr.code === 'auth/wrong-password' || signInErr.code === 'auth/invalid-credential') {
          setError('Invalid email or password.');
        } else if (signInErr.code === 'auth/user-not-found') {
          setError('Admin account not registered');
        } else if (signInErr.code === 'auth/invalid-email') {
          setError('Invalid administrator email format.');
        } else if (signInErr.code === 'auth/too-many-requests') {
          setError('Too many failed attempts. Please wait a moment before retrying.');
        } else {
          setError(signInErr.message || 'Firebase Authentication failed. Please check your credentials.');
        }
        return;
      }

      const currentUser = auth.currentUser || userCredential.user;
      const authenticatedEmail = currentUser.email || cleanEmail;
      const authenticatedUid = currentUser.uid;

      // 2. Query the "adminuser" collection and verify RBAC
      const result = await verifyAndResolveAdmin(authenticatedUid, authenticatedEmail, currentUser.displayName);

      if (!result.success || !result.adminProfile) {
        await signOut(auth);
        setError(result.errorMessage || 'Admin account not registered');
        return;
      }

      // 3. Allow access to Admin Dashboard
      onAdminAuthenticated(result.adminProfile);
    } catch (err: any) {
      console.error('Admin authentication error:', err);
      setError(err.message || 'An unexpected error occurred during authentication.');
    } finally {
      setLoading(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-8 space-y-4">
        <div className="w-12 h-12 border-3 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
        <div className="font-mono text-xs text-slate-400">Verifying Administrator Security Privileges...</div>
      </div>
    );
  }

  return (
    <div className="min-h-[85vh] flex flex-col items-center justify-center px-4 py-8 relative">
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,rgba(255,176,32,0.08),transparent_60%)]" />

      <div className="w-full max-w-[460px] relative z-10 space-y-6">
        {/* Back Link */}
        {onExitAdminMode && (
          <button
            type="button"
            onClick={onExitAdminMode}
            className="text-xs font-mono text-slate-400 hover:text-white flex items-center space-x-1.5 transition-colors cursor-pointer"
          >
            <span>← Return to Public Citizen Interface</span>
          </button>
        )}

        {/* Brand Card Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-mono">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>RESTRICTED ADMINISTRATIVE TERMINAL</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight font-space">
            CivicTwin <span className="text-amber-400">Admin Dashboard</span>
          </h1>

          <p className="text-xs text-slate-400 max-w-[400px] mx-auto leading-relaxed">
            Only authorized municipal administrator IDs added in Firebase can access this dashboard.
          </p>
        </div>

        {/* Main Auth Form Container */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl space-y-6">
          {/* Header Title inside card */}
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-800">
            <Lock className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-bold text-white font-space">
              Authorized Admin Sign In
            </h2>
            <span className="ml-auto text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
              Strict RBAC
            </span>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/50 text-rose-200 text-xs flex items-start space-x-2.5 animate-in fade-in">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed font-mono">{error}</span>
            </div>
          )}

          {/* Form Content */}
          <form onSubmit={handleSignIn} className="space-y-4">
            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
                <Mail className="w-3.5 h-3.5 text-amber-400" />
                <span>Admin User ID / Email <span className="text-amber-400">*</span></span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@civictwin.gov.in"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                  <span>Admin Password <span className="text-amber-400">*</span></span>
                </label>
                <span className="text-[10px] text-slate-500 font-mono">Firebase RBAC</span>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter administrator password"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-3.5 pr-10 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50 mt-3"
            >
              {loading ? (
                <div className="flex items-center space-x-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                  <span>Verifying Admin Permissions in Firebase...</span>
                </div>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Authenticate & Enter Admin Dashboard</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Security Compliance note */}
        <div className="text-center font-mono text-[11px] text-slate-500 flex items-center justify-center space-x-2">
          <Database className="w-3.5 h-3.5 text-amber-500/70" />
          <span>Strict Role Verification via Cloud Firestore & Firebase Auth</span>
        </div>
      </div>
    </div>
  );
};
