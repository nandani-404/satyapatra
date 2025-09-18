import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBsLW2aDswXtvZ2qrCoOVaTkHhStC1fWTg",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "sell-fe76f.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "sell-fe76f",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "sell-fe76f.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "692404408011",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:692404408011:web:f61db4b0508715a7ff954e",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-DXYGWDC17K"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);

// Initialize Analytics (optional) - handle gracefully if blocked
let analytics = null;
if (typeof window !== 'undefined') {
  try {
    // Dynamically import analytics to avoid blocking issues
    import('firebase/analytics').then(({ getAnalytics }) => {
      analytics = getAnalytics(app);
    }).catch((error) => {
      console.log('Firebase Analytics blocked or unavailable:', error.message);
    });
  } catch (error) {
    console.log('Firebase Analytics not available:', error.message);
  }
}

export { analytics };
export default app;