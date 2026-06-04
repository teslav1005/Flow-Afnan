import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getDatabase } from "firebase/database";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBA3w0gv38P6Ry_m3sMwXI-l-_NGuWKCUA",
  authDomain: "flow-afnan.firebaseapp.com",
  projectId: "flow-afnan",
  storageBucket: "flow-afnan.firebasestorage.app",
  messagingSenderId: "730735289702",
  appId: "1:730735289702:web:5b21d8fa380cb09e0f54a7",
  measurementId: "G-90ZX8YBJ6D"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app);
const storage = getStorage(app);
const rtdb = getDatabase(app);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export { app, analytics, db, storage, rtdb, auth, googleProvider };
