
import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc, getDoc, onSnapshot } from "firebase/firestore";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "firebase/auth";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyClkak8tDFwcHT83TTHf4nmaBXckEOJRLI",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "bi-explorer-pro.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "bi-explorer-pro",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "bi-explorer-pro.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "12603027732",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:12603027732:web:8fb636059c2729d776d201",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-FBZ61HW8LK"
};

// Check if Firebase is configured
export const isFirebaseConfigured = !!firebaseConfig.apiKey;

let app: any;
let db: any;
let auth: any;
let analytics: any;
let isFirebaseInitialized = false;
const googleProvider = new GoogleAuthProvider();

if (isFirebaseConfigured) {
  try {
    app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);
    isFirebaseInitialized = true;
    if (typeof window !== "undefined") {
      analytics = getAnalytics(app);
    }
  } catch (error) {
    console.error("Firebase initialization error:", error);
    isFirebaseInitialized = false;
  }
}

export { db, auth, googleProvider, analytics, isFirebaseInitialized };
export { doc, setDoc, getDoc, onSnapshot, signInWithPopup, signOut, onAuthStateChanged };
