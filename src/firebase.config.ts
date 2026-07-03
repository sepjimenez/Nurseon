// src/firebase.config.ts
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

// Debug: Check if env vars are loading
console.log("🔍 Checking environment variables...");
console.log("VITE_FIREBASE_API_KEY:", import.meta.env.VITE_FIREBASE_API_KEY);
console.log("VITE_FIREBASE_AUTH_DOMAIN:", import.meta.env.VITE_FIREBASE_AUTH_DOMAIN);
console.log("VITE_FIREBASE_PROJECT_ID:", import.meta.env.VITE_FIREBASE_PROJECT_ID);

// Check if env vars exist
if (!import.meta.env.VITE_FIREBASE_API_KEY) {
  console.error("❌ VITE_FIREBASE_API_KEY is undefined!");
  console.error("Please check your .env file and restart the dev server.");
  throw new Error("Firebase API Key is missing. Please check your environment variables.");
}

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

console.log("✅ Firebase Config loaded:", {
  apiKey: firebaseConfig.apiKey ? "✓ Present" : "✗ Missing",
  authDomain: firebaseConfig.authDomain ? "✓ Present" : "✗ Missing",
  projectId: firebaseConfig.projectId ? "✓ Present" : "✗ Missing",
});

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();