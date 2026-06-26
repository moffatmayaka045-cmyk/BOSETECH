import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyCrkatzuKiaVXmorbODyEA-KSg76nqPXwA",
  authDomain: "bosatech-cf438.firebaseapp.com",
  databaseURL: "https://bosatech-cf438-default-rtdb.firebaseio.com",
  projectId: "bosatech-cf438",
  storageBucket: "bosatech-cf438.firebasestorage.app",
  messagingSenderId: "459175133647",
  appId: "1:459175133647:web:8816b1a8338f7f146b12ba",
  measurementId: "G-J783PMFYJ3",
};

const app = initializeApp(firebaseConfig);

export const analytics = getAnalytics(app);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Secondary app/auth instance used for creating system users without
// affecting the primary app's authenticated user session.
const secondaryApp = initializeApp(firebaseConfig, "secondary");
export const secondaryAuth = getAuth(secondaryApp);

export default app;
