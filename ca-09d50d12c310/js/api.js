import { getAuth, setPersistence, browserSessionPersistence, signInWithEmailAndPassword, signOut, onAuthStateChanged }
  from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { collection, query, orderBy, limit, onSnapshot, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp }
  from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js';
import { httpsCallable } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js';
import { app, db, fns } from '../../services/firebase.js';

export const auth = getAuth(app);
export { setPersistence, browserSessionPersistence, signInWithEmailAndPassword, signOut, onAuthStateChanged };

export const call = (name, data) => httpsCallable(fns, name)(data).then((r) => r.data);

// Live list; returns the unsubscribe function. cb(rows) or cb(null, error).
export function watch(col, cb, { order = 'createdAt', dir = 'desc', max = 300 } = {}) {
  return onSnapshot(query(collection(db, col), orderBy(order, dir), limit(max)),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))), (e) => cb(null, e));
}
export const add = (col, data) => addDoc(collection(db, col), data);
export const patch = (col, id, data) => updateDoc(doc(db, col, id), data);
export const remove = (col, id) => deleteDoc(doc(db, col, id));

// Append-only audit entry (rules force actor = signed-in email and at = server time).
export const logAction = (action, target) =>
  addDoc(collection(db, 'audit_logs'), { actor: auth.currentUser.email, action, target: String(target).slice(0, 120), at: serverTimestamp() }).catch(() => {});

export async function getHistory(code) {
  const s = await getDocs(query(collection(db, 'visas', code, 'history'), orderBy('at', 'desc'), limit(30)));
  return s.docs.map((d) => d.data());
}

const storage = getStorage(app);
export async function uploadImage(file) {
  if (file.size > 2 * 1024 * 1024 || !/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('file');
  const r = ref(storage, `offers/${Date.now()}-${crypto.randomUUID().slice(0, 8)}`);
  await uploadBytes(r, file, { contentType: file.type });
  return getDownloadURL(r);
}
