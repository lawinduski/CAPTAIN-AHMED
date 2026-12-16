// ADMIN PAGE: sign-in, who may enter, the menu (drawer) and the pages.
import { auth, db, state, can, firebaseConfig } from "../core.js";
import { setPersistence, browserSessionPersistence, signInWithEmailAndPassword, sendPasswordResetEmail, onAuthStateChanged, signOut }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc, getDocs, collection, addDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { store, subscribe, start, stop, onNewItem } from "./store.js";
import { $, $$, ic, toast, beep, esc } from "./ui.js";
import { initialSeedItems } from "./seed.js";

// id, icon, title, who may open it (null = everyone signed in, "owner" = owner only, otherwise a permission), file, group
const PAGES = [
  ["overview", "chart", "ئامار", null, "data", 0],
  ["bookings", "plane", "حجزێن گەشتێ و ڤیزایێ", "bookings", "data", 0],
  ["registrations", "cap", "ناڤتۆمارکرنا C.G.T", "bookings", "data", 0],
  ["visas", "visa", "مەلەفێن ڤیزایێ", "visas", "data", 0],
  ["messages", "message", "نامە", "messages", "data", 0],
  ["offers", "briefcase", "ئۆفەر و کۆرس", "offers", "content", 1],
  ["testimonials", "star", "بۆچوونێن کڕیاران", "content", "content", 1],
  ["gallery", "image", "وێنە (گاڵەری)", "content", "content", 1],
  ["settings", "settings", "ڕێکخستنێن وێبسایتی", "owner", "content", 1],
  ["bans", "ban", "باندکری", "bans", "manage", 2],
  ["admins", "users", "ئەدمین و دەسەڵات", "owner", "manage", 2],
  ["audit", "history", "مێژووی گوهۆڕینان", "owner", "manage", 2]
].map(([id, icon, title, perm, file, group]) => ({ id, icon, title, perm, file, group }));
const GROUPS = ["داتا و داخوازی", "ناڤەڕۆکێ وێبسایتی", "ڕێڤەبرن"];
const allowed = (p) => p.perm === null || (p.perm === "owner" ? state.me.role === "owner" : can(p.perm));

/* ---------- sign in (5 wrong tries lock the form for 5 minutes, on top of Firebase's own protection) ---------- */
const fails = () => { try { return JSON.parse(localStorage.getItem("ca_adm_fail") || "[0,0]"); } catch { return [0, 0]; } };
function lockLeft() {
  const [n, ts] = fails();
  const left = n >= 5 ? ts + 5 * 60000 - Date.now() : 0;
  if (n >= 5 && left <= 0) localStorage.removeItem("ca_adm_fail");
  return Math.max(0, left);
}
const bump = (ok) => ok ? localStorage.removeItem("ca_adm_fail") : localStorage.setItem("ca_adm_fail", JSON.stringify([fails()[0] + 1, Date.now()]));
const loginError = (msg, detail = "", good = false) => {
  const e = $("#loginErr");
  e.classList.toggle("text-rose-400", !good);
  e.classList.toggle("text-emerald-400", good);
  e.innerHTML = esc(msg) + (detail ? `<span dir="ltr" class="block mt-1.5 text-[11px] text-slate-400 font-mono break-all text-start">${esc(detail)}</span>` : "");
  e.classList.remove("hidden");
};
// What a sign-in error code means (shown to whoever is trying to sign in, to make set-up problems easy to find)
const HINTS = {
  "auth/invalid-credential": "ئیمەیڵ یان پاسوۆرد ل ڤی پڕۆژەیێ Firebase ڕاست نینە. دوگمەیا «پاسوۆرد بیرکرییە؟» بکە دا پاسوۆردەکێ نوو دانێی، و ناڤێ پڕۆژەی ل خوارێ ب یێ Firebase Console بەراورد بکە.",
  "auth/wrong-password": "پاسوۆرد خەلەتە.",
  "auth/user-not-found": "ئەڤ هەژمارە ل ڤی پڕۆژەیێ Firebase نینە (firebaseConfig ل js/core.js بپشکنە).",
  "auth/invalid-email": "ئیمەیڵ ب شێوەیەکێ ڕاست نەهاتیە نڤیسین.",
  "auth/operation-not-allowed": "Email/Password ل Firebase ← Authentication ← Sign-in method نەهاتیە چالاککرن.",
  "auth/api-key-not-valid.-please-pass-a-valid-api-key.": "apiKey ل js/core.js خەلەتە.",
  "auth/invalid-api-key": "apiKey ل js/core.js خەلەتە.",
  "auth/network-request-failed": "ئینتەرنێت نینە یان بلۆک کریە.",
  "auth/too-many-requests": "گەلەک هەوڵ هاتنە دان؛ پشتی چەند خولەکەکان دووبارە بکە.",
  "auth/user-disabled": "ئەڤ هەژمارە ل Firebase هاتیە ڕاگرتن."
};

$("#loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("#loginErr").classList.add("hidden");
  if (lockLeft()) return loginError("گەلەک هەوڵ هاتنە دان. پشتی چەند خولەکەکان دووبارە بکە.");
  const btn = e.target.querySelector("button");
  btn.disabled = true;
  try {
    await setPersistence(auth, browserSessionPersistence); // the session ends when the tab is closed
    await signInWithEmailAndPassword(auth, $("#loginEmail").value.trim().toLowerCase(), $("#loginPass").value.trim()); // trimmed, exactly like the old site
    bump(true);
    $("#loginPass").value = "";
  } catch (err) { bump(false); loginError(HINTS[err.code] || "چوونە ژوور سەرنەکەفت.", err.code || String(err.message || err)); }
  finally { btn.disabled = false; }
});
$("#logoutBtn").addEventListener("click", () => signOut(auth));
$("#projLine").textContent = "Firebase project: " + firebaseConfig.projectId; // so you can compare it with the project in Firebase Console

// Sends a "choose a new password" e-mail. If no e-mail arrives, that address has no account in THIS project.
$("#resetBtn").addEventListener("click", async () => {
  const email = $("#loginEmail").value.trim().toLowerCase();
  if (!email) return loginError("ل سەرەتا ئیمەیڵێ بنڤیسە.");
  try {
    await sendPasswordResetEmail(auth, email);
    loginError(`ئەگەر ئەڤ ئیمەیڵە ل پڕۆژەیا (${firebaseConfig.projectId}) هەبیت، لینکەکا دانانا پاسوۆردەکێ نوو دێ بۆ هێتە هنارتن. Spam ژی بپشکنە.`, "", true);
  } catch (err) { loginError(HINTS[err.code] || "نەهاتە هنارتن.", err.code || String(err.message || err)); }
});

let idleTimer;
const arm = () => { clearTimeout(idleTimer); if (state.me) idleTimer = setTimeout(() => signOut(auth), 60 * 60000); };
["click", "keydown", "pointerdown"].forEach((ev) => document.addEventListener(ev, arm, { passive: true }));

/* ---------- menu (drawer) ---------- */
const drawer = $("#drawer"), backdrop = $("#drawerBackdrop");
const setDrawer = (open) => { drawer.classList.toggle("open", open); backdrop.classList.toggle("open", open); };
$("#menuBtn").addEventListener("click", () => setDrawer(true));
$("#drawerClose").addEventListener("click", () => setDrawer(false));
backdrop.addEventListener("click", () => setDrawer(false));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setDrawer(false); });

function buildDrawer() {
  let html = "";
  GROUPS.forEach((g, gi) => {
    const items = PAGES.filter((p) => p.group === gi && allowed(p));
    if (!items.length) return;
    html += `<div class="drawer-group">${g}</div>` + items.map((p) =>
      `<a href="#/${p.id}" data-page="${p.id}" class="drawer-link">${ic(p.icon)}<span>${p.title}</span><span class="count hidden" data-count="${p.id}"></span></a>`).join("");
  });
  $("#drawerNav").innerHTML = html;
}

// red numbers next to "new" items
const isNew = (x) => (x.status || "new") === "new";
function updateBadges() {
  const n = {
    bookings: store.bookings.filter((b) => b.portal !== "institute" && isNew(b)).length,
    registrations: store.bookings.filter((b) => b.portal === "institute" && isNew(b)).length,
    messages: store.messages.filter(isNew).length
  };
  $$("[data-count]").forEach((el) => { const v = n[el.dataset.count] || 0; el.textContent = v; el.classList.toggle("hidden", !v); });
  $("#menuDot").classList.toggle("hidden", !(n.bookings + n.registrations + n.messages));
}

/* ---------- pages ---------- */
let cleanup = null, token = 0;
async function route() {
  if (!state.me) return;
  const id = location.hash.replace(/^#\/?/, "");
  const page = PAGES.find((p) => p.id === id && allowed(p)) || PAGES.find(allowed);
  if (page.id !== id) { location.hash = "#/" + page.id; return; }
  setDrawer(false);
  $$("[data-page]").forEach((a) => a.classList.toggle("active", a.dataset.page === page.id));
  $("#pageTitle").textContent = page.title;
  if (cleanup) { try { cleanup(); } catch { /* ignore */ } cleanup = null; }
  const root = $("#page");
  root.replaceChildren();
  root.onclick = root.onchange = root.oninput = root.onsubmit = null;
  const mine = ++token;
  const mod = await import(`./pages-${page.file}.js`);
  if (mine !== token) return;
  cleanup = mod[page.id].mount(root, state.me);
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", route);

onNewItem((key, item) => {
  toast(key === "bookings" ? `${item.portal === "institute" ? "ناڤتۆمارکرنەکا نوو" : "حجزەکا نوو"}: ${item.name}` : `نامەیەکا نوو: ${item.name}`);
  beep();
});

/* ---------- who is signed in: only people listed (and active) in "admins" get in ---------- */
onAuthStateChanged(auth, async (user) => {
  stop();
  state.me = null;
  if (!user) { $("#appShell").classList.add("hidden"); $("#loginScreen").classList.remove("hidden"); return; }
  let data = null, why = "", detail = "";
  try {
    const s = await getDoc(doc(db, "admins", user.uid));
    if (!s.exists()) { why = `ئیمەیڵ و پاسوۆرد ڕاستن، بەلێ ل Firestore ← admins دۆکیومێنتەک ب ڤی Document ID نینە. ناڤێ دۆکیومێنتی دڤێت ب تەمامی ئەڤە بیت:`; detail = user.uid; }
    else if (s.data().active !== true) { why = "دۆکیومێنت هەیە، بەلێ خانەیا active دڤێت ب جۆرێ boolean و ب نرخێ true بیت (نە نڤیسین)."; detail = `active = ${JSON.stringify(s.data().active)}`; }
    else data = s.data();
  } catch (e) {
    console.warn(e);
    why = e.code === "permission-denied" ? "Firestore Rules نەهاتینە Publish (یان فایلا firestore.rules یا دروست نەهاتیە دانان)." : "خواندنا داتابەیسێ سەرنەکەفت: Firestore Database دڤێت هاتبیتە دروستکرن و firebaseConfig دڤێت یێ هەمان پڕۆژەیێ بیت.";
    detail = e.code || String(e.message || e);
  }
  if (!data) { await signOut(auth); loginError(why, detail); return; }
  state.me = { uid: user.uid, email: user.email, role: data.role === "owner" ? "owner" : "admin", perms: data.perms || {} };
  $("#loginScreen").classList.add("hidden");
  $("#appShell").classList.remove("hidden");
  $("#roleBadge").textContent = state.me.role === "owner" ? "OWNER" : "ADMIN";
  $("#whoami").textContent = user.email;
  buildDrawer();
  start();
  ["bookings", "messages"].forEach((k) => subscribe(k, updateBadges));
  route();
  arm();
  seedIfEmpty();
});

// First sign-in on an empty database: add the sample offers (the old site did the same)
async function seedIfEmpty() {
  if (!can("offers") || localStorage.getItem("cgt_seeded_v1")) return;
  try {
    const snap = await getDocs(collection(db, "offers"));
    if (snap.empty) for (const item of initialSeedItems) await addDoc(collection(db, "offers"), item);
    localStorage.setItem("cgt_seeded_v1", "true");
  } catch (e) { console.warn(e); }
}
