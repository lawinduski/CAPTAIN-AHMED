// Live data for the dashboard. One listener per collection (only what the person may read), shared by all pages.
import { db, state, can, nowStr } from "../core.js";
import { collection, doc, query, orderBy, limit, onSnapshot, addDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const store = { bookings: [], messages: [], visas: [], offers: [], testimonials: [], gallery: [], banned: [], admins: [], audit: [], settings: null };
const subs = {};
const newItemHandlers = [];
let unsubs = [];

const emit = (k) => (subs[k] || []).forEach((fn) => fn(store[k]));
export function subscribe(key, fn) {
  (subs[key] ||= []).push(fn);
  fn(store[key]);
  return () => { subs[key] = subs[key].filter((f) => f !== fn); };
}
export const onNewItem = (fn) => newItemHandlers.push(fn); // called when a booking/message arrives while the page is open

function listen(key, q, notify = false) {
  let first = true;
  unsubs.push(onSnapshot(q, (snap) => {
    if (notify && !first) snap.docChanges().forEach((c) => { if (c.type === "added") newItemHandlers.forEach((fn) => fn(key, c.doc.data())); });
    first = false;
    store[key] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    emit(key);
  }, (e) => console.warn(key, e.code)));
}

export function start() {
  if (can("bookings")) listen("bookings", query(collection(db, "bookings"), orderBy("createdAt", "desc")), true);
  if (can("messages")) listen("messages", query(collection(db, "messages"), orderBy("createdAt", "desc")), true);
  if (can("visas")) listen("visas", query(collection(db, "visas"), orderBy("createdAt", "desc")));
  if (can("offers")) listen("offers", query(collection(db, "offers"), orderBy("createdAt", "desc")));
  if (can("content")) {
    listen("testimonials", query(collection(db, "testimonials"), orderBy("createdAt", "desc")));
    listen("gallery", query(collection(db, "gallery"), orderBy("createdAt", "desc"), limit(60)));
  }
  if (can("bans")) listen("banned", collection(db, "banned_users"));
  if (state.me.role === "owner") {
    listen("admins", collection(db, "admins"));
    listen("audit", query(collection(db, "audit_logs"), orderBy("at", "desc"), limit(300)));
    unsubs.push(onSnapshot(doc(db, "settings", "site"), (s) => { store.settings = s.exists() ? s.data() : {}; emit("settings"); }, (e) => console.warn("settings", e.code)));
  }
}

export function stop() {
  unsubs.forEach((u) => u());
  unsubs = [];
  Object.keys(store).forEach((k) => { store[k] = k === "settings" ? null : []; });
}

// Every important change is written to the change history (the owner can read it)
export const logAction = (action, target) => state.me
  ? addDoc(collection(db, "audit_logs"), { actor: state.me.email, action, target: String(target).slice(0, 120), at: Date.now(), atText: nowStr() }).catch(() => {})
  : null;
