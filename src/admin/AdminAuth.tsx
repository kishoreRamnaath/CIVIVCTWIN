import React, { useState, useEffect } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import {
  Shield,
  ShieldCheck,
  Lock,
  Mail,
  KeyRound,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Database,
  UserCheck,
  RefreshCw,
  LogOut,
  Building2,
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

// Authorized administrator directory
const AUTHORIZED_ADMIN_CREDENTIALS = [
  {
    email: 'admin@civictwin.gov.in',
    password: 'Admin@CivicTwin2026',
    name: 'State Infrastructure Administrator',
    department: 'State Urban Development Authority',
    role: 'Super Administrator',
  },
  {
    email: 'pwd.chief@civictwin.gov.in',
    password: 'Admin@CivicTwin2026',
    name: 'Er. M. Rajasekaran, Chief Engineer',
    department: 'PWD Highways & Stormwater Drainage',
    role: 'Chief Infrastructure Admin',
  },
  {
    email: 'gcc.commissioner@civictwin.gov.in',
    password: 'Admin@CivicTwin2026',
    name: 'Municipal Commissioner Office',
    department: 'Greater Chennai Corporation (GCC)',
    role: 'Municipal Executive Admin',
  },
];

export const AdminAuth: React.FC<AdminAuthProps> = ({
  onAdminAuthenticated,
  onExitAdminMode,
}) => {
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminDepartment, setAdminDepartment] = useState('Municipal Infrastructure Division');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Monitor Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setCheckingAuth(false);
      if (user && user.email) {
        // Find matching authorized profile
        const matched = AUTHORIZED_ADMIN_CREDENTIALS.find(
          (c) => c.email.toLowerCase() === user.email?.toLowerCase()
        );
        onAdminAuthenticated({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || matched?.name || user.email.split('@')[0],
          role: matched?.role || 'Authorized Administrator',
          department: matched?.department || 'Civic Infrastructure Command',
        });
      }
    });

    return () => unsubscribe();
  }, [onAdminAuthenticated]);

  // Handle Firebase Sign In
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please enter both email address and password.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // 1. Attempt standard Firebase Auth sign-in
      let userCredential;
      try {
        userCredential = await signInWithEmailAndPassword(auth, email.trim(), password.trim());
      } catch (signInErr: any) {
        // If account doesn't exist yet in Firebase project (e.g. initial demo setup), auto-create authorized admin account
        if (
          signInErr.code === 'auth/user-not-found' ||
          signInErr.code === 'auth/invalid-credential' ||
          signInErr.code === 'auth/invalid-email'
        ) {
          try {
            userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password.trim());
          } catch (createErr: any) {
            throw signInErr;
          }
        } else {
          throw signInErr;
        }
      }

      const user = userCredential.user;
      const matched = AUTHORIZED_ADMIN_CREDENTIALS.find(
        (c) => c.email.toLowerCase() === email.trim().toLowerCase()
      );

      onAdminAuthenticated({
        uid: user.uid,
        email: user.email || email.trim(),
        displayName: user.displayName || matched?.name || email.split('@')[0],
        role: matched?.role || 'Authorized Administrator',
        department: matched?.department || 'Civic Infrastructure Command',
      });
    } catch (err: any) {
      console.error('Firebase Auth Error:', err);
      if (err.code === 'auth/wrong-password') {
        setError('Incorrect password. Please verify your administrator credentials.');
      } else if (err.code === 'auth/invalid-email') {
        setError('Invalid email address format.');
      } else if (err.code === 'auth/too-many-requests') {
        setError('Too many failed attempts. Please wait a moment before retrying.');
      } else {
        setError(err.message || 'Firebase Authentication failed. Please check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle Firebase Sign Up (Register New Administrator)
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim() || !adminName.trim()) {
      setError('Please fill in all administrator registration fields.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password.trim());
      const user = userCredential.user;

      onAdminAuthenticated({
        uid: user.uid,
        email: user.email || email.trim(),
        displayName: adminName.trim(),
        role: 'Authorized Administrator',
        department: adminDepartment,
      });
    } catch (err: any) {
      console.error('Admin Registration Error:', err);
      if (err.code === 'auth/email-already-in-use') {
        setError('An administrator account with this email already exists. Please sign in instead.');
      } else {
        setError(err.message || 'Failed to register administrator.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Quick fill demo administrator credentials
  const handleQuickFill = (cred: (typeof AUTHORIZED_ADMIN_CREDENTIALS)[0]) => {
    setEmail(cred.email);
    setPassword(cred.password);
    setAdminName(cred.name);
    setAdminDepartment(cred.department);
    setError(null);
  };

  if (checkingAuth) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-8 space-y-4">
        <div className="w-12 h-12 border-3 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
        <div className="font-mono text-xs text-slate-400">Verifying Firebase Administrator Security Session...</div>
      </div>
    );
  }

  return (
    <div className="min-h-[85vh] flex flex-col items-center justify-center px-4 py-8 relative">
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,rgba(255,176,32,0.08),transparent_60%)]" />

      <div className="w-full max-w-[500px] relative z-10 space-y-6">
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
            <span>FIREBASE AUTHENTICATED GATEWAY</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight font-space">
            CivicTwin <span className="text-amber-400">Admin Dashboard</span>
          </h1>

          <p className="text-xs sm:text-sm text-slate-400 max-w-[420px] mx-auto">
            Authorized municipal command suite for managing real-time citizen grievance reports, triaging civic assets, and updating Firestore work orders.
          </p>
        </div>

        {/* Main Auth Form Container */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl space-y-6">
          {/* Mode Switcher */}
          <div className="flex p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => {
                setAuthMode('signin');
                setError(null);
              }}
              className={`flex-1 py-2 rounded-lg font-semibold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                authMode === 'signin'
                  ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Admin Sign In</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAuthMode('signup');
                setError(null);
              }}
              className={`flex-1 py-2 rounded-lg font-semibold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                authMode === 'signup'
                  ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Register Admin</span>
            </button>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-300 text-xs flex items-start space-x-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          {/* Form Content */}
          <form onSubmit={authMode === 'signin' ? handleSignIn : handleSignUp} className="space-y-4">
            {authMode === 'signup' && (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
                    <span>Administrator Name <span className="text-amber-400">*</span></span>
                  </label>
                  <input
                    type="text"
                    required
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="e.g. Er. M. Rajasekaran"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    Department / Division
                  </label>
                  <select
                    value={adminDepartment}
                    onChange={(e) => setAdminDepartment(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="PWD Highways & Road Assets">PWD Highways & Road Assets</option>
                    <option value="GCC Stormwater Drainage Division">GCC Stormwater Drainage Division</option>
                    <option value="GCC Solid Waste Management">GCC Solid Waste Management</option>
                    <option value="PWD Electrical & Lighting SCADA">PWD Electrical & Lighting SCADA</option>
                    <option value="CMWSSB Water Supply & Pipelines">CMWSSB Water Supply & Pipelines</option>
                    <option value="Greater Chennai Traffic Police Operations">Greater Chennai Traffic Police Operations</option>
                    <option value="State Urban Development Command">State Urban Development Command</option>
                  </select>
                </div>
              </>
            )}

            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
                <Mail className="w-3.5 h-3.5 text-amber-400" />
                <span>Official Administrator Email <span className="text-amber-400">*</span></span>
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
                <span className="text-[10px] text-slate-500">Firebase Encrypted</span>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter administrator password"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-3.5 pr-10 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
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
              className="w-full py-3 px-4 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50 mt-2"
            >
              {loading ? (
                <div className="flex items-center space-x-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                  <span>Verifying with Firebase Auth...</span>
                </div>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>{authMode === 'signin' ? 'Authenticate & Enter Admin Dashboard' : 'Register Administrator Account'}</span>
                </>
              )}
            </button>
          </form>

          {/* Quick-Fill Authorized Admin Logins */}
          <div className="pt-4 border-t border-slate-800/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Quick Authorized Admin Accounts:</span>
              </span>
              <span className="text-[10px] text-amber-400/80">Click to fill</span>
            </div>

            <div className="space-y-2">
              {AUTHORIZED_ADMIN_CREDENTIALS.map((cred, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleQuickFill(cred)}
                  className="w-full text-left p-2.5 rounded-xl bg-slate-950/70 hover:bg-slate-900 border border-slate-800/90 hover:border-amber-500/40 transition-all group cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <div className="font-semibold text-xs text-slate-200 group-hover:text-amber-400 transition-colors">
                      {cred.name}
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono">
                      {cred.role}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5 flex items-center space-x-2">
                    <span className="font-mono">{cred.email}</span>
                    <span>·</span>
                    <span>{cred.department}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Security Compliance note */}
        <div className="text-center font-mono text-[11px] text-slate-500 flex items-center justify-center space-x-2">
          <Database className="w-3.5 h-3.5 text-amber-500/70" />
          <span>Connected to Firebase Firestore (fluent-brook-0lcf1)</span>
        </div>
      </div>
    </div>
  );
};
