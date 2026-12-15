
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDVVHcfP_tjIClTx9fuvDeC0Csk96QpSlk",
  authDomain: "captain-ahmed-746a8.firebaseapp.com",
  projectId: "captain-ahmed-746a8",
  storageBucket: "captain-ahmed-746a8.firebasestorage.app",
  messagingSenderId: "382707373605",
  appId: "1:382707373605:web:f9b8d741b4d8ce3f14d1cc"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
