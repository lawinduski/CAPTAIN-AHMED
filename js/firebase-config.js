
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyAo7CdX54bvggh-gLCdzp0BDWomDjxJ8_Q",
  authDomain: "ahmedduski-b971f.firebaseapp.com",
  projectId: "ahmedduski-b971f",
  storageBucket: "ahmedduski-b971f.firebasestorage.app",
  messagingSenderId: "903741694598",
  appId: "1:903741694598:web:2d8176d866af921b09a707"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
