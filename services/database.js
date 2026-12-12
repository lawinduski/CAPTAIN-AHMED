import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp }
  from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { db } from './firebase.js';

export function watchOffers(onData, onError) {
  const q = query(collection(db, 'offers'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (s) => onData(s.docs.map((d) => ({ id: d.id, ...d.data() }))), onError);
}

const create = (name) => (data) =>
  addDoc(collection(db, name), { ...data, status: 'new', createdAt: serverTimestamp() });

export const createBooking = create('bookings');
export const createMessage = create('messages');
