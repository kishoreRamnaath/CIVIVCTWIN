import React, { useState, useEffect } from 'react';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  updateDoc,
} from 'firebase/firestore';
import { db, firebaseConfig } from '../lib/firebase';
import {
  Shield,
  ShieldCheck,
  UserPlus,
  KeyRound,
  Mail,
  Building2,
  Lock,
  Eye,
  EyeOff,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Users,
  RefreshCw,
  Sparkles,
  Search,
  UserCheck,
  ShieldAlert,
} from 'lucide-react';

export interface AdminRecord {
  id?: string;
  uid: string;
  email: string;
  name: string;
  role: string;
  department: string;
  status: 'Active' | 'Suspended';
  createdAt: string;
  createdBy?: string;
}

interface AdminUserManagementProps {
  currentAdmin: {
    uid: string;
    email: string;
    displayName: string;
    role: string;
    department: string;
  };
}

const PRESET_DEPARTMENTS = [
  'PWD Highways & Road Assets',
  'GCC Stormwater Drainage Division',
  'GCC Solid Waste Management',
  'PWD Electrical & Lighting SCADA',
  'CMWSSB Water Supply & Pipelines',
  'Greater Chennai Traffic Police Operations',
  'State Urban Development Command',
  'Municipal Commissioner Directorate',
];

const PRESET_ROLES = [
  'Super Administrator',
  'Chief Infrastructure Admin',
  'Municipal Executive Admin',
  'Divisional Field Officer',
  'Operations Supervisor',
];

export const AdminUserManagement: React.FC<AdminUserManagementProps> = ({ currentAdmin }) => {
  const [adminsList, setAdminsList] = useState<AdminRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Form state for creating a new admin
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminRole, setNewAdminRole] = useState(PRESET_ROLES[0]);
  const [newAdminDepartment, setNewAdminDepartment] = useState(PRESET_DEPARTMENTS[0]);
  const [showPassword, setShowPassword] = useState(false);
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{ text: string; isError?: boolean } | null>(null);

  const showActionNotice = (text: string, isError: boolean = false) => {
    setActionNotice({ text, isError });
    setTimeout(() => setActionNotice(null), 3500);
  };

  // Real-time listener for Firestore `adminuser` and `admins` collections
  useEffect(() => {
    setLoading(true);
    const adminUserCol = collection(db, 'adminuser');
    const adminsCol = collection(db, 'admins');

    const unsubscribe = onSnapshot(
      adminUserCol,
      (snapshot) => {
        const fetchedAdmins: AdminRecord[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as any;
          fetchedAdmins.push({
            id: docSnap.id,
            uid: data.uid || docSnap.id,
            email: data.email || '',
            name: data.name || data.employeeID || 'Administrator',
            role: data.role || 'ADMIN_USER',
            department: data.department || 'admin',
            status: data.authorized === false ? 'Suspended' : 'Active',
            createdAt: data.createdAt || new Date().toISOString(),
            createdBy: data.createdBy || 'System',
          });
        });

        // Ensure the current admin is always represented if not in list
        const existsCurrent = fetchedAdmins.some(
          (a) => a.email?.toLowerCase() === currentAdmin.email?.toLowerCase()
        );
        if (!existsCurrent && currentAdmin.email) {
          fetchedAdmins.unshift({
            id: currentAdmin.uid || 'current-admin',
            uid: currentAdmin.uid || 'current-admin',
            email: currentAdmin.email,
            name: currentAdmin.displayName || 'Primary Administrator',
            role: currentAdmin.role || 'ADMIN_USER',
            department: currentAdmin.department || 'admin',
            status: 'Active',
            createdAt: new Date().toISOString(),
            createdBy: 'System Root',
          });
        }

        setAdminsList(fetchedAdmins);
        setLoading(false);
      },
      (error) => {
        console.error('Error fetching adminuser from Firestore:', error);
        // Fallback to admins collection
        onSnapshot(adminsCol, (snap2) => {
          const fList: AdminRecord[] = [];
          snap2.forEach((d) => {
            fList.push({ ...d.data(), id: d.id } as AdminRecord);
          });
          setAdminsList(fList);
          setLoading(false);
        });
      }
    );

    return () => unsubscribe();
  }, [currentAdmin]);

  // Handle adding new Admin user into Firebase Auth + Firestore
  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const trimmedEmail = newAdminEmail.trim().toLowerCase();
    const trimmedName = newAdminName.trim();
    const password = newAdminPassword.trim();

    if (!trimmedEmail || !trimmedName || !password) {
      setFormError('Please fill in all required fields.');
      return;
    }

    if (password.length < 6) {
      setFormError('Password must be at least 6 characters long.');
      return;
    }

    setCreatingAdmin(true);

    try {
      // Step 1: Create the user in Firebase Auth using a transient secondary app
      // This prevents the current logged-in super admin from being signed out!
      const secondaryAppName = `adminCreateApp-${Date.now()}-${Math.random().toString(36).substring(7)}`;
      const secondaryApp = initializeApp(firebaseConfig, secondaryAppName);
      const secondaryAuth = getAuth(secondaryApp);

      let createdUid = '';
      try {
        const userCredential = await createUserWithEmailAndPassword(
          secondaryAuth,
          trimmedEmail,
          password
        );
        createdUid = userCredential.user.uid;

        // Set display name in Firebase Auth
        await updateProfile(userCredential.user, {
          displayName: trimmedName,
        });
      } finally {
        // Always clean up the temporary app instance
        try {
          await deleteApp(secondaryApp);
        } catch (cleanupErr) {
          console.warn('Secondary app cleanup warning:', cleanupErr);
        }
      }

      // Step 2: Store Admin Record in Cloud Firestore `adminuser` and `admins` collections
      const adminDocId = createdUid || trimmedEmail.replace(/[^a-zA-Z0-9]/g, '_');
      const adminPayload: AdminRecord = {
        uid: createdUid,
        email: trimmedEmail,
        name: trimmedName,
        role: newAdminRole,
        department: newAdminDepartment,
        status: 'Active',
        createdAt: new Date().toISOString(),
        createdBy: currentAdmin.email || 'Super Admin',
      };

      const adminUserPayload = {
        authorized: true,
        department: 'admin',
        email: trimmedEmail,
        employeeID: adminDocId,
        role: 'ADMIN_USER',
        name: trimmedName,
        uid: createdUid,
        createdAt: new Date().toISOString(),
        createdBy: currentAdmin.email || 'Super Admin',
      };

      await Promise.all([
        setDoc(doc(db, 'adminuser', adminDocId), adminUserPayload),
        setDoc(doc(db, 'admins', adminDocId), adminPayload),
      ]);

      setFormSuccess(
        `Administrator account "${trimmedName}" (${trimmedEmail}) successfully registered in Firebase Auth and Firestore!`
      );
      showActionNotice(`Admin created in Firebase Auth: ${trimmedEmail}`);

      // Reset form
      setNewAdminName('');
      setNewAdminEmail('');
      setNewAdminPassword('');
      setNewAdminRole(PRESET_ROLES[0]);
      setNewAdminDepartment(PRESET_DEPARTMENTS[0]);
    } catch (err: any) {
      console.error('Error creating admin in Firebase:', err);
      if (err.code === 'auth/email-already-in-use') {
        setFormError('A Firebase user account with this email already exists. You can assign them an admin profile.');
      } else if (err.code === 'auth/invalid-email') {
        setFormError('Please provide a valid email format.');
      } else if (err.code === 'auth/weak-password') {
        setFormError('The password is too weak. Please use at least 6 characters.');
      } else {
        setFormError(err.message || 'Failed to create administrator account in Firebase.');
      }
    } finally {
      setCreatingAdmin(false);
    }
  };

  // Toggle Admin Status in Firestore
  const handleToggleStatus = async (admin: AdminRecord) => {
    if (!admin.id) return;
    const newStatus = admin.status === 'Active' ? 'Suspended' : 'Active';
    const authorized = newStatus === 'Active';
    try {
      await Promise.all([
        updateDoc(doc(db, 'adminuser', admin.id), {
          authorized,
          status: newStatus,
          updatedAt: new Date().toISOString(),
        }).catch(() => null),
        updateDoc(doc(db, 'admins', admin.id), {
          status: newStatus,
          updatedAt: new Date().toISOString(),
        }).catch(() => null),
      ]);
      showActionNotice(`Admin "${admin.name}" status updated to ${newStatus}.`);
    } catch (err: any) {
      showActionNotice(`Failed to update status: ${err.message}`, true);
    }
  };

  // Delete Admin Record from Firestore
  const handleDeleteAdmin = async (admin: AdminRecord) => {
    if (!admin.id) return;
    if (admin.email?.toLowerCase() === currentAdmin.email?.toLowerCase()) {
      showActionNotice('You cannot delete your own active admin account.', true);
      return;
    }

    if (!window.confirm(`Are you sure you want to remove administrator "${admin.name}" (${admin.email}) from Firestore?`)) {
      return;
    }

    try {
      await Promise.all([
        deleteDoc(doc(db, 'adminuser', admin.id)).catch(() => null),
        deleteDoc(doc(db, 'admins', admin.id)).catch(() => null),
      ]);
      showActionNotice(`Administrator "${admin.name}" removed from Firestore.`);
    } catch (err: any) {
      showActionNotice(`Failed to remove admin: ${err.message}`, true);
    }
  };

  const filteredAdmins = adminsList.filter((a) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      (a.name || '').toLowerCase().includes(q) ||
      (a.email || '').toLowerCase().includes(q) ||
      (a.role || '').toLowerCase().includes(q) ||
      (a.department || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Toast */}
      {actionNotice && (
        <div
          className={`fixed bottom-6 right-6 z-50 rounded-xl px-4 py-3 flex items-center space-x-2 text-xs font-mono border shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-bottom-2 ${
            actionNotice.isError
              ? 'bg-rose-950/95 border-rose-500/40 text-rose-200'
              : 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
          }`}
        >
          {actionNotice.isError ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{actionNotice.text}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-slate-900/90 to-slate-900/90 border border-amber-500/30 backdrop-blur-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start space-x-3.5">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center text-slate-950 font-bold shadow-lg shadow-amber-500/20 shrink-0 mt-0.5">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-lg font-bold text-white font-space">
                Admin User & Access Control Management
              </h2>
              <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-mono font-bold">
                SUPER ADMIN RESTRICTED
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 max-w-[650px] leading-relaxed">
              Public admin registration is disabled. Only logged-in administrators can create and provision new administrator credentials directly into Firebase Authentication and Firestore.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3 self-start md:self-auto shrink-0 font-mono text-xs text-amber-300/90 bg-slate-950/80 px-3 py-2 rounded-xl border border-slate-800">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Logged in as: <strong>{currentAdmin.email}</strong></span>
        </div>
      </div>

      {/* 2-Column Grid: Left Create Admin Form, Right Admins Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Add New Admin Form (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 backdrop-blur-xl shadow-xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <UserPlus className="w-4 h-4 text-amber-400" />
                <h3 className="font-bold text-sm text-white font-space">
                  Add Administrator to Firebase
                </h3>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                Direct Provisioning
              </span>
            </div>

            {/* Error & Success Feedback */}
            {formError && (
              <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-300 text-xs flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            {formSuccess && (
              <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 text-xs flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{formSuccess}</span>
              </div>
            )}

            <form onSubmit={handleCreateAdmin} className="space-y-4">
              {/* Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-amber-400" />
                  <span>Administrator Full Name <span className="text-amber-400">*</span></span>
                </label>
                <input
                  type="text"
                  required
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  placeholder="e.g. Er. K. Anand, Executive Officer"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Email / User ID */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
                  <Mail className="w-3.5 h-3.5 text-amber-400" />
                  <span>Admin User ID / Email <span className="text-amber-400">*</span></span>
                </label>
                <input
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="e.g. anand.pwd@civictwin.gov.in"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                    <span>Admin Password <span className="text-amber-400">*</span></span>
                  </label>
                  <span className="text-[10px] font-mono text-slate-500">Min 6 characters</span>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={newAdminPassword}
                    onChange={(e) => setNewAdminPassword(e.target.value)}
                    placeholder="Create initial admin password"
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

              {/* Role */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
                  <Shield className="w-3.5 h-3.5 text-amber-400" />
                  <span>Administrative Role</span>
                </label>
                <select
                  value={newAdminRole}
                  onChange={(e) => setNewAdminRole(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                >
                  {PRESET_ROLES.map((role, idx) => (
                    <option key={idx} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>

              {/* Department */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
                  <Building2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>Department / Division</span>
                </label>
                <select
                  value={newAdminDepartment}
                  onChange={(e) => setNewAdminDepartment(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                >
                  {PRESET_DEPARTMENTS.map((dept, idx) => (
                    <option key={idx} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              {/* Submit Action */}
              <button
                type="submit"
                disabled={creatingAdmin}
                className="w-full py-3 px-4 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50 mt-2"
              >
                {creatingAdmin ? (
                  <div className="flex items-center space-x-2">
                    <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                    <span>Adding to Firebase Auth & Firestore...</span>
                  </div>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Create & Provision Admin in Firebase</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Right: Existing Admins List (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 backdrop-blur-xl shadow-xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <Users className="w-4 h-4 text-amber-400" />
                <h3 className="font-bold text-sm text-white font-space">
                  Authorized Administrators Directory ({filteredAdmins.length})
                </h3>
              </div>

              {/* Search Bar */}
              <div className="relative w-full sm:w-60">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search administrators..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {loading ? (
              <div className="p-8 text-center space-y-2">
                <RefreshCw className="w-5 h-5 animate-spin text-amber-400 mx-auto" />
                <div className="text-xs font-mono text-slate-400">Loading administrators from Firestore...</div>
              </div>
            ) : filteredAdmins.length === 0 ? (
              <div className="p-8 text-center space-y-2 bg-slate-950/60 rounded-xl border border-slate-800">
                <Users className="w-6 h-6 text-slate-600 mx-auto" />
                <div className="text-xs text-slate-400 font-semibold">No administrators match your search.</div>
              </div>
            ) : (
              <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                {filteredAdmins.map((admin, idx) => {
                  const isCurrent = admin.email?.toLowerCase() === currentAdmin.email?.toLowerCase();
                  return (
                    <div
                      key={admin.id || idx}
                      className={`p-4 rounded-xl border transition-all ${
                        isCurrent
                          ? 'bg-amber-500/10 border-amber-500/40 shadow-sm'
                          : 'bg-slate-950/70 border-slate-800/90 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <span className="font-semibold text-xs text-white">
                              {admin.name}
                            </span>
                            {isCurrent && (
                              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                                YOU (Active Session)
                              </span>
                            )}
                            <span
                              className={`text-[9.5px] font-mono px-2 py-0.5 rounded border ${
                                admin.status === 'Active'
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                                  : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                              }`}
                            >
                              {admin.status}
                            </span>
                          </div>

                          <div className="text-[11px] font-mono text-amber-300/80 flex items-center space-x-1.5">
                            <Mail className="w-3 h-3" />
                            <span>{admin.email}</span>
                          </div>

                          <div className="text-[11px] text-slate-400 flex items-center space-x-2 pt-0.5">
                            <span className="font-semibold text-slate-300">{admin.role}</span>
                            <span>•</span>
                            <span className="text-slate-400">{admin.department}</span>
                          </div>

                          {admin.createdAt && (
                            <div className="text-[10px] font-mono text-slate-500">
                              Added: {new Date(admin.createdAt).toLocaleDateString()} by {admin.createdBy || 'Super Admin'}
                            </div>
                          )}
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center space-x-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(admin)}
                            disabled={isCurrent}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-mono border transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                              admin.status === 'Active'
                                ? 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
                                : 'bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 border-emerald-700/60'
                            }`}
                            title={admin.status === 'Active' ? 'Suspend admin' : 'Activate admin'}
                          >
                            {admin.status === 'Active' ? 'Suspend' : 'Activate'}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteAdmin(admin)}
                            disabled={isCurrent}
                            className="p-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 border border-rose-800/40 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                            title="Remove Administrator from Firestore"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
