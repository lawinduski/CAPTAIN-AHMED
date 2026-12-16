
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyAP9P67ks2G-OAMQTlnCehvLHdWncLFWdY",
  authDomain: "captain-ahmed-26387.firebaseapp.com",
  projectId: "captain-ahmed-26387",
  storageBucket: "captain-ahmed-26387.firebasestorage.app",
  messagingSenderId: "577452968227",
  appId: "1:577452968227:web:2fe9e9de94fbd75d692496"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
