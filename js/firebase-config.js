
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyB5m0M5gs-GH3cSXUve90qoFIEcKHjeyBc",
  authDomain: "captain-ahmed-5495b.firebaseapp.com",
  projectId: "captain-ahmed-5495b",
  storageBucket: "captain-ahmed-5495b.firebasestorage.app",
  messagingSenderId: "559337657463",
  appId: "1:559337657463:web:8837d55c283d36c5cee272"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
