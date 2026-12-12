import { httpsCallable } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js';
import { fns } from './firebase.js';

const call = httpsCallable(fns, 'trackVisa');

// Resolves to { status, visaType, publicNote, updatedAt|null }; rejects with a functions/* error code.
export async function trackVisa(code, phone) {
  return (await call({ code, phone })).data;
}
