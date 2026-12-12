import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { getFunctions } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js';

// Public web config (not a secret): access is enforced by security/firestore.rules and Cloud Functions.
const firebaseConfig = {
  apiKey: 'AIzaSyDUX0oMIwiPDdbPxSKJkjHoIcUkZQbGMBE',
  authDomain: 'captain-ahmed.firebaseapp.com',
  projectId: 'captain-ahmed',
  storageBucket: 'captain-ahmed.firebasestorage.app',
  messagingSenderId: '168385308763',
  appId: '1:168385308763:web:789245165da46d552c377e'
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const fns = getFunctions(app, 'europe-west1');
