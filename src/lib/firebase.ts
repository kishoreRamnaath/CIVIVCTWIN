import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAnalytics, isSupported } from 'firebase/analytics';

// Your web app's Firebase configuration
export const firebaseConfig = {
  apiKey: "AIzaSyDVgEGiy3QiUPgiM8glm5B_oCGXMDoSzRw",
  authDomain: "civic-twin-8a1d4.firebaseapp.com",
  projectId: "civic-twin-8a1d4",
  storageBucket: "civic-twin-8a1d4.firebasestorage.app",
  messagingSenderId: "215114168868",
  appId: "1:215114168868:web:d8dd580a0bf76bab3376b1",
  measurementId: "G-RJ6VJWJ23L"
};

// Initialize Firebase App
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Firebase Authentication instance
export const auth = getAuth(app);

// Firebase Firestore instance (default database for civic-twin-8a1d4)
export const db = getFirestore(app);

// Firebase Storage instance
export const storage = getStorage(app);

// Firebase Analytics instance (safely initialized in browser environments)
export let analytics: ReturnType<typeof getAnalytics> | null = null;
if (typeof window !== 'undefined') {
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  }).catch(() => {
    // Analytics optional fallback
  });
}

export default app;
