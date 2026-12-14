// ADMIN: login, roles (owner / admins) and the dashboard. Nothing here runs for normal visitors.
import { auth, db, firebaseConfig, state, can, $, esc, nowStr, compressImage, randomCode } from "./core.js";
import { initializeApp, deleteApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut, createUserWithEmailAndPassword, setPersistence, browserSessionPersistence }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc, writeBatch, query, orderBy, limit, onSnapshot }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const PERMS = { offers: "➕ ئۆفەر و کۆرس", bookings: "📅 حجز و ناڤتۆمارکرن", visas: "🛂 ڤیزا", messages: "📩 نامە", bans: "🚫 باندکرن" };
const BOOKING_STATUS = [["new", "🆕 نوو"], ["contacted", "📞 پەیوەندی پێ هاتە کرن"], ["done", "✅ تەمام بوو"], ["rejected", "❌ ڕەتکرا"]];
const VISA_BADGE = { approved: "🟢 دەرچوو", embassy: "🔵 بالیۆزخانە", rejected: "🔴 ڕەتکرن", submitted: "🟡 وەرگرتن" };
const DEFAULT_IMG = "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=800&q=80";
const EMPTY = '<p class="text-xs text-slate-500">چ تۆمار نینن.</p>';

let unsubs = [];
let visas = {};

const watch = (q, fn) => unsubs.push(onSnapshot(q, fn, (e) => console.warn("database:", e.code)));
const fail = (err) => alert("❌ نەهاتە ئەنجامدان: " + (err.code || err.message));

// Every important change is written to the change history (visible to the owner)
const logAction = (action, target) => state.me
  ? addDoc(collection(db, "audit_logs"), { actor: state.me.email, action, target: String(target).slice(0, 120), at: Date.now(), atText: nowStr() }).catch(() => {})
  : null;

/* ================= hidden entrance + login ================= */
let taps = 0, tapTimer;
window.handleSecretLogoTap = () => {
  if (auth.currentUser) return $("adminPanel").scrollIntoView({ behavior: "smooth" });
  taps++;
  clearTimeout(tapTimer);
  tapTimer = setTimeout(() => { taps = 0; }, 2000);
  if (taps >= 5) { taps = 0; $("authModal").classList.remove("hidden"); }
};
if (new URLSearchParams(location.search).get("key") === CA_CONFIG.adminKey) $("authModal").classList.remove("hidden");
window.closeAuthModal = () => $("authModal").classList.add("hidden");
$("authPassword").addEventListener("keydown", (e) => { if (e.key === "Enter") window.handleFirebaseLogin(); });

// 5 wrong tries lock the form for 5 minutes (on top of Firebase's own protection)
const fails = () => { try { return JSON.parse(localStorage.getItem("ca_adm_fail") || "[0,0]"); } catch { return [0, 0]; } };
function lockLeft() {
  const [n, ts] = fails();
  const left = n >= 5 ? ts + 5 * 60000 - Date.now() : 0;
  if (n >= 5 && left <= 0) localStorage.removeItem("ca_adm_fail");
  return Math.max(0, left);
}
const bump = (ok) => ok ? localStorage.removeItem("ca_adm_fail") : localStorage.setItem("ca_adm_fail", JSON.stringify([fails()[0] + 1, Date.now()]));

window.handleFirebaseLogin = async () => {
  const email = $("authEmail").value.trim().toLowerCase();
  const pass = $("authPassword").value;
  if (!email || !pass) return alert("هیڤیە ئیمەیڵ و پاسوۆردی بنڤیسە!");
  if (lockLeft()) return alert("گەلەک هەوڵ هاتنە دان. پشتی چەند خولەکەکان دووبارە بکە.");
  try {
    await setPersistence(auth, browserSessionPersistence); // the session ends when the tab is closed
    await signInWithEmailAndPassword(auth, email, pass);
    bump(true);
    $("authPassword").value = "";
    closeAuthModal();
  } catch {
    bump(false);
    alert("ئیمەیڵ، پاسوۆرد یان دەسەڵات ڕاست نینە!");
  }
};
window.logoutFirebaseUser = () => signOut(auth);

let idle;
const arm = () => { clearTimeout(idle); if (state.me) idle = setTimeout(() => signOut(auth), 60 * 60000); };
["click", "keydown", "pointerdown"].forEach((ev) => document.addEventListener(ev, arm, { passive: true }));

/* ================= who is signed in ================= */
onAuthStateChanged(auth, async (user) => {
  unsubs.forEach((u) => u());
  unsubs = [];
  state.me = null;
  if (user) {
    let data = null;
    try {
      const s = await getDoc(doc(db, "admins", user.uid)); // only people listed in "admins" and active get in
      if (s.exists() && s.data().active === true) data = s.data();
    } catch (e) { console.warn(e); }
    if (!data) { await signOut(auth); alert("🚫 ئەڤ هەژمارە دەسەڵاتا ڕێڤەبەریێ نینە."); return; }
    state.me = { uid: user.uid, email: user.email, role: data.role === "owner" ? "owner" : "admin", perms: data.perms || {} };
  }
  renderSession();
  if (state.me) { startListeners(); seedIfEmpty(); arm(); }
});

function renderSession() {
  const me = state.me;
  $("roleBadge").classList.toggle("hidden", !me);
  $("roleBadge").textContent = me?.role === "owner" ? "OWNER" : "ADMIN";
  $("adminPanel").classList.toggle("hidden", !me);
  ["travelBookingsList", "cgtBookingsList", "adminVisaList", "adminMessagesList", "adminBansList", "adminStaffList", "adminAuditList"].forEach((id) => { $(id).innerHTML = ""; });
  if (me) {
    let first = null;
    document.querySelectorAll(".admin-tab-btn").forEach((b) => {
      const p = b.dataset.perm;
      const ok = p === "owner" ? me.role === "owner" : can(p);
      b.classList.toggle("hidden", !ok);
      if (ok && !first) first = b.id.replace("btn-", "");
    });
    $("newAdminPerms").innerHTML = Object.entries(PERMS).map(([k, l]) =>
      `<label class="flex items-center gap-1.5"><input type="checkbox" class="new-admin-perm accent-amber-500" value="${k}"> ${l}</label>`).join("");
    if (first) switchAdminTab(first);
  }
  document.dispatchEvent(new CustomEvent("ca-session")); // lets the public part show/hide edit buttons
}

/* ================= live lists ================= */
const bookingCard = (id, b) => `
  <div class="bg-slate-900/95 p-4 rounded-2xl border border-slate-800 space-y-2">
    <div class="flex items-center justify-between gap-2">
      <span class="font-extrabold text-white text-sm">👤 ${esc(b.name)}</span>
      <span class="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded-md">🕒 ${esc(b.submittedAt)}</span>
    </div>
    <div class="text-xs font-bold text-amber-400">${esc(b.serviceLabel)}</div>
    <div class="text-xs text-slate-300 bg-slate-800/70 p-2 rounded-xl">${esc(b.details)}</div>
    <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
      <a href="tel:${esc(b.phone)}" class="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-extrabold" dir="ltr">📞 ${esc(b.phone)}</a>
      <select data-act="booking-status" data-id="${esc(id)}" class="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-white outline-none">
        ${BOOKING_STATUS.map(([v, l]) => `<option value="${v}" ${(b.status || "new") === v ? "selected" : ""}>${l}</option>`).join("")}
      </select>
      <div class="flex gap-1.5">
        ${can("bans") ? `<button data-act="ban" data-device="${esc(b.deviceId)}" data-phone="${esc(b.phone)}" data-label="${esc(b.name + " (" + b.phone + ")")}" class="px-2.5 py-1.5 rounded-lg bg-rose-950 text-rose-400 border border-rose-500/30 text-[11px] font-bold">🚫 باند</button>` : ""}
        <button data-act="del" data-col="bookings" data-id="${esc(id)}" class="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-400 text-[11px] font-bold">🗑️</button>
      </div>
    </div>
  </div>`;

const messageCard = (id, m) => `
  <div class="bg-slate-900 p-4 rounded-2xl border border-slate-800 space-y-2">
    <div class="flex justify-between items-center text-xs">
      <span class="font-extrabold text-white">👤 ${esc(m.name)} (${esc(m.phone)})</span>
      <span class="text-[10px] text-slate-400">🕒 ${esc(m.submittedAt)}</span>
    </div>
    <p class="text-xs text-slate-300 bg-slate-800/70 p-2.5 rounded-xl">${esc(m.content)}</p>
    <div class="flex justify-end gap-2">
      ${can("bans") ? `<button data-act="ban" data-device="${esc(m.deviceId)}" data-phone="${esc(m.phone)}" data-label="${esc(m.name)}" class="px-2.5 py-1 rounded-lg bg-rose-950 text-rose-400 text-[11px] font-bold">🚫 باندکرن</button>` : ""}
      <button data-act="del" data-col="messages" data-id="${esc(id)}" class="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-400 text-[11px] font-bold">🗑️ ژێبرن</button>
    </div>
  </div>`;

const visaRow = (v) => `
  <div class="flex flex-wrap items-center justify-between gap-2 bg-slate-800/80 p-3 rounded-xl border border-slate-700 text-xs">
    <div class="flex items-center gap-2.5">
      <input type="checkbox" value="${esc(v.code)}" class="visa-bulk-cb w-4 h-4 accent-amber-500">
      <span class="font-extrabold text-amber-400" dir="ltr">${esc(v.code)}</span>
      <span class="font-bold text-white">${esc(v.name)}</span>
      <span class="text-slate-400">(${esc(v.country)})</span>
    </div>
    <div class="flex items-center gap-2">
      <span class="font-bold">${VISA_BADGE[v.status] || VISA_BADGE.submitted}</span>
      <button data-act="visa-del" data-code="${esc(v.code)}" class="text-rose-400 hover:text-rose-300 font-bold px-2">🗑️</button>
    </div>
  </div>`;

const banRow = (id, d) => `
  <div class="flex items-center justify-between bg-slate-900 p-3 rounded-xl border border-rose-500/30 text-xs">
    <div><span class="font-bold text-rose-400">${esc(d.label || id)}</span><span class="text-slate-500 block text-[10px]">باندکری ل: ${esc(d.bannedAt)}</span></div>
    <button data-act="unban" data-id="${esc(id)}" class="px-3 py-1 rounded-lg bg-emerald-600/20 text-emerald-400 font-bold">✅ لادانا باندی</button>
  </div>`;

const staffRow = (id, a) => `
  <div class="bg-slate-900 p-4 rounded-2xl border border-slate-800 space-y-3" data-staff="${esc(id)}">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <span class="font-extrabold text-white text-sm" dir="ltr">${esc(a.email)}</span>
      <span class="flex gap-2">
        <span class="text-[10px] px-2.5 py-1 rounded-full font-bold ${a.role === "owner" ? "bg-amber-500/20 text-amber-400" : "bg-sky-500/20 text-sky-400"}">${a.role === "owner" ? "OWNER" : "ADMIN"}</span>
        ${a.active === false ? '<span class="text-[10px] px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-400 font-bold">ڕاگیرکری</span>' : ""}
      </span>
    </div>
    ${a.role === "owner" ? "" : `
      <div class="flex flex-wrap gap-3 text-xs text-slate-300">
        ${Object.entries(PERMS).map(([k, l]) => `<label class="flex items-center gap-1.5"><input type="checkbox" data-perm-box="${k}" ${a.perms?.[k] ? "checked" : ""} class="accent-amber-500"> ${l}</label>`).join("")}
      </div>
      <div class="flex flex-wrap gap-2">
        <button data-act="staff-save" data-id="${esc(id)}" class="px-3 py-1.5 rounded-lg gold-bg text-slate-950 text-xs font-extrabold">💾 خەزنکرن</button>
        <button data-act="staff-toggle" data-id="${esc(id)}" data-active="${a.active !== false}" class="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-bold">${a.active === false ? "✅ چالاککرن" : "⏸️ ڕاگرتن"}</button>
        <button data-act="staff-del" data-id="${esc(id)}" class="px-3 py-1.5 rounded-lg bg-rose-500/20 text-rose-400 text-xs font-bold">🗑️ ژێبرن</button>
      </div>`}
  </div>`;

function startListeners() {
  if (can("bookings")) watch(query(collection(db, "bookings"), orderBy("createdAt", "desc")), (snap) => {
    let trv = "", cgt = "", nt = 0, nc = 0;
    snap.forEach((d) => { const b = d.data(); if (b.portal === "institute") { cgt += bookingCard(d.id, b); nc++; } else { trv += bookingCard(d.id, b); nt++; } });
    $("travelBookingsList").innerHTML = trv || EMPTY;
    $("cgtBookingsList").innerHTML = cgt || EMPTY;
    $("countTravelBookings").textContent = nt;
    $("countCgtBookings").textContent = nc;
  });
  if (can("messages")) watch(query(collection(db, "messages"), orderBy("createdAt", "desc")), (snap) => {
    let html = "";
    snap.forEach((d) => { html += messageCard(d.id, d.data()); });
    $("adminMessagesList").innerHTML = html || EMPTY;
    $("countMessages").textContent = snap.size;
  });
  if (can("visas")) watch(query(collection(db, "visas"), orderBy("createdAt", "desc")), (snap) => {
    visas = {};
    let html = "";
    snap.forEach((d) => { visas[d.id] = { code: d.id, ...d.data() }; html += visaRow(visas[d.id]); });
    $("adminVisaList").innerHTML = html || EMPTY;
  });
  if (can("bans")) watch(collection(db, "banned_users"), (snap) => {
    let html = "";
    snap.forEach((d) => { html += banRow(d.id, d.data()); });
    $("adminBansList").innerHTML = html || EMPTY;
  });
  if (state.me.role === "owner") {
    watch(collection(db, "admins"), (snap) => {
      let html = "";
      snap.forEach((d) => { html += staffRow(d.id, d.data()); });
      $("adminStaffList").innerHTML = html;
    });
    watch(query(collection(db, "audit_logs"), orderBy("at", "desc"), limit(150)), (snap) => {
      let html = "";
      snap.forEach((d) => {
        const l = d.data();
        html += `<div class="flex flex-wrap items-center gap-2 bg-slate-900 p-2.5 rounded-xl border border-slate-800 text-[11px]">
          <span class="text-slate-500">${esc(l.atText)}</span><span class="font-bold text-white" dir="ltr">${esc(l.actor)}</span>
          <span class="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300" dir="ltr">${esc(l.action)}</span><span class="text-slate-400" dir="ltr">${esc(l.target)}</span></div>`;
      });
      $("adminAuditList").innerHTML = html || EMPTY;
    });
  }
}

/* ================= buttons inside the panel ================= */
$("adminPanel").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-act]");
  if (!b || b.tagName === "SELECT") return;
  const d = b.dataset;
  try {
    if (d.act === "del") {
      if (!confirm("ئەڤ تۆمارە بهێتە ژێبرن؟")) return;
      await deleteDoc(doc(db, d.col, d.id));
      logAction("delete." + d.col, d.id);
    } else if (d.act === "ban") {
      if (!confirm(`ئەرێ تە دڤێت (${d.label}) باند بکەی دا نەشێت چ نامە یان حجزێن دی فرێکەت؟`)) return;
      for (const id of [d.device, (d.phone || "").replace(/\s+/g, "")].filter(Boolean)) {
        await setDoc(doc(db, "banned_users", id.replace(/\//g, "")), { label: d.label, bannedAt: new Date().toLocaleString("ku-IQ") });
      }
      logAction("ban", d.label);
      alert("🚫 ب سەرکەفتیانە هاتە باندکرن!");
    } else if (d.act === "unban") {
      await deleteDoc(doc(db, "banned_users", d.id));
      logAction("unban", d.id);
    } else if (d.act === "visa-del") {
      if (!confirm(`کۆدێ (${d.code}) بهێتە ژێبرن؟`)) return;
      const batch = writeBatch(db);
      batch.delete(doc(db, "visas", d.code));
      batch.delete(doc(db, "visa_public", d.code));
      await batch.commit();
      logAction("visa.delete", d.code);
    } else if (d.act === "staff-save") {
      const perms = {};
      b.closest("[data-staff]").querySelectorAll("[data-perm-box]").forEach((c) => { perms[c.dataset.permBox] = c.checked; });
      await updateDoc(doc(db, "admins", d.id), { perms });
      logAction("admin.permissions", d.id);
      alert("✅ دەسەڵات هاتنە خەزنکرن.");
    } else if (d.act === "staff-toggle") {
      await updateDoc(doc(db, "admins", d.id), { active: d.active !== "true" });
      logAction(d.active === "true" ? "admin.disable" : "admin.enable", d.id);
    } else if (d.act === "staff-del") {
      if (!confirm("ئەڤ ئەدمینە بهێتە ژێبرن؟ (هەژمارا وی ل Firebase دمینیت، بەلێ چ دەسەڵات نامینن)")) return;
      await deleteDoc(doc(db, "admins", d.id));
      logAction("admin.delete", d.id);
    }
  } catch (err) { fail(err); }
});

$("adminPanel").addEventListener("change", async (e) => {
  const s = e.target.closest('[data-act="booking-status"]');
  if (!s) return;
  try { await updateDoc(doc(db, "bookings", s.dataset.id), { status: s.value }); logAction("booking.status:" + s.value, s.dataset.id); }
  catch (err) { fail(err); }
});

/* ================= admins (owner only) ================= */
window.createAdminAccount = async () => {
  if (state.me?.role !== "owner") return;
  const email = $("newAdminEmail").value.trim().toLowerCase();
  const pass = $("newAdminPass").value;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return alert("ئیمەیڵ ڕاست نینە!");
  if (pass.length < 8) return alert("پاسوۆرد دڤێت ٨ پیت یان زێدەتر بیت!");
  const perms = {};
  Object.keys(PERMS).forEach((k) => { perms[k] = false; });
  document.querySelectorAll(".new-admin-perm:checked").forEach((c) => { perms[c.value] = true; });

  // A second, temporary connection creates the account so the owner stays signed in.
  const second = initializeApp(firebaseConfig, "second-" + Date.now());
  const secondAuth = getAuth(second);
  try {
    const cred = await createUserWithEmailAndPassword(secondAuth, email, pass);
    await setDoc(doc(db, "admins", cred.user.uid), { email, role: "admin", active: true, perms, createdAt: Date.now(), createdBy: state.me.email });
    logAction("admin.create", email);
    $("newAdminEmail").value = "";
    $("newAdminPass").value = "";
    document.querySelectorAll(".new-admin-perm").forEach((c) => { c.checked = false; });
    alert("✅ ئەدمین هاتە دروستکرن. ئیمەیڵ و پاسوۆردی بدە وی.");
  } catch (err) {
    alert(err.code === "auth/email-already-in-use" ? "❌ ئەڤ ئیمەیڵە ب ڤی ناڤی هەیە ل Firebase." : "❌ نەهاتە دروستکرن: " + (err.code || err.message));
  } finally {
    await signOut(secondAuth).catch(() => {});
    await deleteApp(second).catch(() => {});
  }
};

/* ================= visa codes ================= */
const publicCopy = (v) => ({ status: v.status, country: v.country, note: v.note || "", updatedAt: v.updatedAt });
// The customer page reads only visa_public (no name, no phone). Both copies are always written together.

window.saveSingleVisa = async () => {
  let code = $("visaCodeInput").value.trim().toUpperCase();
  const name = $("visaNameInput").value.trim();
  const country = $("visaCountryInput").value.trim() || "ئەلمانیا / ئەورۆپا";
  const status = $("visaStatusInput").value;
  const note = $("visaNoteInput").value.trim();
  if (!name) return alert("ناڤێ کڕیاری بنڤیسە!");
  try {
    if (!code) { do { code = randomCode(); } while ((await getDoc(doc(db, "visas", code))).exists()); }
    else if (!/^[A-Z0-9-]{3,24}$/.test(code)) return alert("کۆد دڤێت تەنها پیتێن ئینگلیزی، ژمارە و (-) بیت.");
    const updatedAt = nowStr();
    const batch = writeBatch(db);
    batch.set(doc(db, "visas", code), { code, name, country, status, note, updatedAt, createdAt: visas[code]?.createdAt || Date.now() });
    batch.set(doc(db, "visa_public", code), { status, country, note, updatedAt });
    await batch.commit();
    logAction("visa.save:" + status, code);
    ["visaCodeInput", "visaNameInput", "visaCountryInput", "visaNoteInput"].forEach((id) => { $(id).value = ""; });
    alert(`✅ مەلەفێ (${code}) ب سەرکەفتیانە هاتە تۆمارکرن!\nکۆدێ کڕیاری: ${code}`);
  } catch (err) { fail(err); }
};

window.toggleSelectAllVisas = (checked) => document.querySelectorAll(".visa-bulk-cb").forEach((cb) => { cb.checked = checked; });

window.applyBulkVisaUpdate = async () => {
  const codes = [...document.querySelectorAll(".visa-bulk-cb:checked")].map((cb) => cb.value).slice(0, 200);
  if (!codes.length) return alert("هیڤیە ل سەرەتا مەلەفان هەلبژێرە (چێک بکە)!");
  const status = $("bulkVisaStatus").value;
  const note = $("bulkVisaNote").value.trim();
  const updatedAt = nowStr();
  try {
    const batch = writeBatch(db);
    codes.forEach((code) => {
      const v = visas[code];
      if (!v) return;
      const nv = { ...v, status, updatedAt, ...(note ? { note } : {}) };
      batch.set(doc(db, "visas", code), nv);
      batch.set(doc(db, "visa_public", code), publicCopy(nv));
    });
    await batch.commit();
    logAction("visa.bulk:" + status, codes.length + " files");
    alert(`🚀 ڕەوشا (${codes.length}) مەلەفان ب ئێک کلیک هاتە گوهۆڕین!`);
  } catch (err) { fail(err); }
};

// One click copies every old visa file to the public status list (needed once for files made before this update)
window.syncVisaPublic = async () => {
  const list = Object.values(visas);
  if (!list.length) return alert("چ مەلەف نینن.");
  try {
    for (let i = 0; i < list.length; i += 400) {
      const batch = writeBatch(db);
      list.slice(i, i + 400).forEach((v) => batch.set(doc(db, "visa_public", v.code), publicCopy(v)));
      await batch.commit();
    }
    logAction("visa.sync", list.length + " files");
    alert(`✅ ${list.length} مەلەف هاتنە هاوکاتکرن.`);
  } catch (err) { fail(err); }
};

/* ================= offers and courses ================= */
const TEXT_FIELDS = { newTitle: "title", newPrice: "price", newDiscount: "discountPrice", newDuration: "duration", newImgUrl: "image", newDesc: "desc",
                      newTitleAr: "title_ar", newTitleEn: "title_en", newDescAr: "desc_ar", newDescEn: "desc_en", newDurAr: "duration_ar", newDurEn: "duration_en" };

window.editFirestoreItem = (docId) => {
  const item = state.offers[docId];
  if (!item || !can("offers")) return;
  switchAdminTab("tab-offers");
  $("editingDocId").value = docId;
  $("newCat").value = item.category;
  Object.entries(TEXT_FIELDS).forEach(([id, key]) => { $(id).value = item[key] || ""; });
  $("formModeTitle").textContent = "✏️ دەستکاریکرنا پۆستی: " + item.title;
  $("publishBtn").textContent = "✅ خەزنکرنا گوهۆڕینان (Update)";
  $("cancelEditBtn").classList.remove("hidden");
  $("adminPanel").scrollIntoView({ behavior: "smooth" });
};

window.resetAdminForm = () => {
  $("editingDocId").value = "";
  Object.keys(TEXT_FIELDS).forEach((id) => { $(id).value = ""; });
  $("newImgFile").value = "";
  $("formModeTitle").textContent = "➕ زێدەکرنا گەشت یان کۆرسەکێ نوو د داتابەیسی دا";
  $("publishBtn").textContent = "💾 بەلاڤکرن د داتابەیسێ زیندی دا";
  $("cancelEditBtn").classList.add("hidden");
};

window.saveItemToFirestore = async () => {
  if (!can("offers")) return;
  const editingId = $("editingDocId").value;
  const title = $("newTitle").value.trim();
  const price = $("newPrice").value.trim();
  if (!title || !price) return alert("ناڤ و نرخێ بنڤیسە!");
  const btn = $("publishBtn");
  const label = btn.textContent;
  btn.disabled = true;
  btn.textContent = "⏳ یێ خەزن دبیت...";
  try {
    const file = $("newImgFile").files[0];
    const image = file ? await compressImage(file) : $("newImgUrl").value.trim();
    const payload = { category: $("newCat").value, image: image || DEFAULT_IMG };
    Object.entries(TEXT_FIELDS).forEach(([id, key]) => { if (key !== "image") payload[key] = $(id).value.trim(); });
    payload.duration = payload.duration || "بەردەستە";
    if (editingId) {
      await updateDoc(doc(db, "offers", editingId), payload);
      logAction("offer.update", editingId);
      alert("✅ گوهۆڕین ب سەرکەفتیانە هاتنە خەزنکرن!");
    } else {
      payload.createdAt = Date.now();
      const ref = await addDoc(collection(db, "offers"), payload);
      logAction("offer.create", ref.id);
      alert("✅ ب سەرکەفتیانە د داتابەیسێ زیندی دا هاتە بەلاڤکرن!");
    }
    resetAdminForm();
  } catch (err) { btn.textContent = label; fail(err); }
  finally { btn.disabled = false; }
};

window.deleteFirestoreItem = async (docId) => {
  if (!can("offers") || !confirm("تۆ پشتڕاستی کو تە دڤێت ڤی پۆستی ژێ ببەی؟")) return;
  try { await deleteDoc(doc(db, "offers", docId)); logAction("offer.delete", docId); } catch (err) { fail(err); }
};

// First sign-in on an empty database: add the sample offers (same as the old site did)
const initialSeedItems = [
  { category: "travel", title: "گروپێ ئەستەنبۆل (تورکیا)", price: "$590", discountPrice: "$525", duration: "٧ شەڤ و ٨ ڕۆژ", desc: "بلیت + هۆتێل ٥ ستێر + تێشت + گەشتێن ناڤخۆیی ب هەمی خزمەتگوزاریان ڤە.", image: "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=800&q=80", createdAt: 1004 },
  { category: "travel", title: "گروپێ دوبەی (ئیمارات)", price: "$890", discountPrice: "$795", duration: "٨ ڕۆژ", desc: "بلیت + ڤیزا + هۆتێل + سەفاری و گەشتێن خۆش ل دوبەی دگەل ڕێبەرێ تایبەت.", image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=800&q=80", createdAt: 1003 },
  { category: "travel", title: "گروپێ بەیروت (لوبنان)", price: "$715", discountPrice: "", duration: "٧ شەڤ و ٨ ڕۆژ", desc: "گەشتەکا نایاب بۆ بەیروت دگەل هۆتێلێن پێنج ستێر و گەڕیانێن گەشتیاری.", image: "https://images.unsplash.com/photo-1579606032821-4e6161c81bd3?auto=format&fit=crop&w=800&q=80", createdAt: 1002 },
  { category: "travel", title: "گروپێ جۆرجیا (تبلیسی و باتومی)", price: "$1,735", discountPrice: "", duration: "٢ تبلیسی + ٣ باتومی + ٢ تبلیسی", desc: "گەشتەکا شاهانە بۆ سروشتێ جوانێ جۆرجیا دگەل هەمی خزمەتگوزاریان.", image: "https://images.unsplash.com/photo-1565008576549-57569a49371d?auto=format&fit=crop&w=800&q=80", createdAt: 1001 },
  { category: "institute", title: "کۆرسێ زمانێ ئەڵمانی - ئاستێ A1", price: "$200", discountPrice: "$150", duration: "٢ هەیڤ (ناڤ پۆلێ / ئۆنلاین)", desc: "فێربوونا زمانێ ئەڵمانی ژ سفرێ ب پرۆگرامێ Schritte International Neu دگەل باوەرناما فەرمی.", image: "https://images.unsplash.com/photo-1527866959252-deab85ef7d1b?auto=format&fit=crop&w=800&q=80", createdAt: 1007 },
  { category: "institute", title: "کۆرسێ زمانێ ئەڵمانی - ئاستێ A2 & B1", price: "$250", discountPrice: "$195", duration: "٢.٥ هەیڤ", desc: "ئامادەکارییا تەمام بۆ ئەزموونا Goethe و ÖSD بۆ ئاوسبیلدونگ و کارێ ئەڵمانیا.", image: "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&q=80", createdAt: 1006 },
  { category: "institute", title: "کۆرسێ زمانێ ئینگلیزی (Speaking & IELTS)", price: "$180", discountPrice: "$135", duration: "٦ حەفتی", desc: "بهێزکرنا قسەکرنێ (Conversation) و ئامادەکاری بۆ ئەزموونێن نێودەوڵەتی ل C.G.T.", image: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=800&q=80", createdAt: 1005 }
];
async function seedIfEmpty() {
  if (!can("offers") || localStorage.getItem("cgt_seeded_v1")) return;
  try {
    const snap = await getDocs(collection(db, "offers"));
    if (snap.empty) for (const item of initialSeedItems) await addDoc(collection(db, "offers"), item);
    localStorage.setItem("cgt_seeded_v1", "true");
  } catch (e) { console.warn(e); }
}
