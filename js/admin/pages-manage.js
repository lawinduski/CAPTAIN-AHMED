// Dashboard pages for management: blocked people, admins and permissions, change history.
import { db, firebaseConfig, state, nowStr } from "../core.js";
import { initializeApp, deleteApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, setDoc, updateDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { store, subscribe, logAction } from "./store.js";
import { $, $$, ic, esc, val, toast, fail, confirmBox, empty, searchBox } from "./ui.js";

/* ================= blocked ================= */
export const bans = {
  mount(root) {
    root.innerHTML = `<div class="a-card space-y-3"><h3 class="view-title">باندکرنا ب دەست</h3>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3"><label class="a-label"><span>ژمارا مۆبایلێ یان ئایدیا ئامیری</span><input id="bId" class="a-input" dir="ltr" maxlength="40"></label>
      <label class="a-label"><span>ناڤ یان تێبینی</span><input id="bLabel" class="a-input" maxlength="80"></label></div>
      <button id="bAdd" class="a-btn gold w-fit">${ic("ban", "ic-sm")} باندکرن</button></div><div id="bList" class="space-y-2"></div>`;
    const draw = () => {
      $("#bList").innerHTML = store.banned.length ? store.banned.map((d) => `<div class="a-card flex items-center justify-between gap-3" data-id="${esc(d.id)}">
        <div class="min-w-0"><div class="font-extrabold text-rose-400 text-sm truncate">${esc(d.label || d.id)}</div><div class="text-[11px] text-slate-500">${esc(d.bannedAt || "")}</div></div>
        <button data-act="unban" class="a-btn">لادانا باندی</button></div>`).join("") : empty();
    };
    root.onclick = async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      try {
        if (b.id === "bAdd") {
          const id = val("bId").replace(/\s+/g, "").replace(/\//g, "");
          if (!id) return toast("ژمارە یان ئایدی بنڤیسە.", "bad");
          await setDoc(doc(db, "banned_users", id), { label: val("bLabel") || id, bannedAt: nowStr() });
          logAction("ban", id); $("#bId").value = $("#bLabel").value = ""; toast("هاتە باندکرن.");
        } else if (b.dataset.act === "unban") {
          const id = b.closest("[data-id]").dataset.id;
          await deleteDoc(doc(db, "banned_users", id)); logAction("unban", id); toast("باند هاتە لادان.");
        }
      } catch (err) { fail(err); }
    };
    return subscribe("banned", draw);
  }
};

/* ================= admins and permissions (owner only) ================= */
const PERMS = { offers: "ئۆفەر و کۆرس", bookings: "حجز و ناڤتۆمارکرن", visas: "ڤیزا", messages: "نامە", content: "بۆچوون و وێنە", bans: "باندکرن" };
const boxes = (on = {}) => Object.entries(PERMS).map(([k, l]) => `<label class="flex items-center gap-1.5 text-xs text-slate-300"><input type="checkbox" data-perm="${k}" ${on[k] ? "checked" : ""} class="accent-amber-500"> ${l}</label>`).join("");

export const admins = {
  mount(root) {
    root.innerHTML = `<div class="a-card space-y-3"><h3 class="view-title">زێدەکرنا ئەدمینەکێ نوو</h3>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3"><label class="a-label"><span>Email</span><input id="aMail" type="email" dir="ltr" class="a-input" autocomplete="off"></label>
      <label class="a-label"><span>پاسوۆرد (٨ پیت یان زێدەتر)</span><input id="aPass" type="password" dir="ltr" class="a-input" autocomplete="new-password"></label></div>
      <p class="text-[11px] text-slate-400">دەسەڵاتێن ڤی ئەدمینی هەلبژێرە:</p><div id="aPerms" class="flex flex-wrap gap-4">${boxes()}</div>
      <button id="aAdd" class="a-btn gold w-fit">${ic("users", "ic-sm")} دروستکرنا ئەدمین</button></div><div id="aList" class="space-y-3"></div>`;
    const draw = () => {
      $("#aList").innerHTML = store.admins.map((a) => `<div class="a-card space-y-3" data-id="${esc(a.id)}" data-active="${a.active !== false}">
        <div class="flex flex-wrap items-center justify-between gap-2"><b dir="ltr" class="text-white text-sm">${esc(a.email)}</b>
          <span class="flex gap-2"><span class="chip ${a.role === "owner" ? "" : "ok"}">${a.role === "owner" ? "OWNER" : "ADMIN"}</span>${a.active === false ? '<span class="chip new">ڕاگیرکری</span>' : ""}</span></div>
        ${a.role === "owner" ? "" : `<div class="flex flex-wrap gap-4" data-perms>${boxes(a.perms)}</div>
          <div class="flex flex-wrap gap-2"><button data-act="save" class="a-btn gold">خەزنکرنا دەسەڵاتان</button>
          <button data-act="toggle" class="a-btn">${a.active === false ? "چالاککرن" : "ڕاگرتن"}</button><button data-act="del" class="a-btn danger">${ic("trash", "ic-sm")}</button></div>`}</div>`).join("");
    };
    async function addAdmin() {
      const email = val("aMail").toLowerCase(), pass = $("#aPass").value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return toast("ئیمەیڵ ڕاست نینە.", "bad");
      if (pass.length < 8) return toast("پاسوۆرد دڤێت ٨ پیت یان زێدەتر بیت.", "bad");
      const perms = {};
      Object.keys(PERMS).forEach((k) => { perms[k] = !!$(`#aPerms [data-perm="${k}"]`).checked; });
      $("#aAdd").disabled = true;
      // A second, temporary connection creates the login, so the owner stays signed in.
      const second = initializeApp(firebaseConfig, "second-" + Date.now());
      const secondAuth = getAuth(second);
      try {
        const cred = await createUserWithEmailAndPassword(secondAuth, email, pass);
        await setDoc(doc(db, "admins", cred.user.uid), { email, role: "admin", active: true, perms, createdAt: Date.now(), createdBy: state.me.email });
        logAction("admin.create", email);
        $("#aMail").value = $("#aPass").value = ""; $$("#aPerms input").forEach((c) => { c.checked = false; });
        toast("ئەدمین هاتە دروستکرن. ئیمەیڵ و پاسوۆردی بدە وی.");
      } catch (err) {
        toast(err.code === "auth/email-already-in-use" ? "ئەڤ ئیمەیڵە پێشتر هەیە." : "نەهاتە دروستکرن: " + (err.code || err.message), "bad");
      } finally {
        await signOut(secondAuth).catch(() => {}); await deleteApp(second).catch(() => {}); $("#aAdd").disabled = false;
      }
    }
    root.onclick = async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.id === "aAdd") return addAdmin();
      const card = b.closest("[data-id]");
      if (!card) return;
      const id = card.dataset.id, a = store.admins.find((x) => x.id === id);
      if (!a || a.role === "owner" || id === state.me.uid) return; // the owner can never be changed here
      try {
        if (b.dataset.act === "save") {
          const perms = {};
          $$("[data-perm]", card).forEach((c) => { perms[c.dataset.perm] = c.checked; });
          await updateDoc(doc(db, "admins", id), { perms }); logAction("admin.permissions", a.email); toast("هاتە خەزنکرن.");
        } else if (b.dataset.act === "toggle") {
          await updateDoc(doc(db, "admins", id), { active: a.active === false }); logAction(a.active === false ? "admin.enable" : "admin.disable", a.email);
        } else if (b.dataset.act === "del" && await confirmBox(`ئەدمینێ (${a.email}) بهێتە ژێبرن؟ هەژمارا وی ل Firebase دمینیت، بەلێ چ دەسەڵات نامینن.`)) {
          await deleteDoc(doc(db, "admins", id)); logAction("admin.delete", a.email); toast("هاتە ژێبرن.");
        }
      } catch (err) { fail(err); }
    };
    return subscribe("admins", draw);
  }
};

/* ================= change history (owner only) ================= */
export const audit = {
  mount(root) {
    let q = "";
    root.innerHTML = `${searchBox("auq", "گەڕان ب کەس یان کاری...")}<div id="auList" class="space-y-2"></div>`;
    const draw = () => {
      const l = store.audit.filter((x) => !q || `${x.actor} ${x.action} ${x.target}`.toLowerCase().includes(q));
      $("#auList").innerHTML = l.length ? l.map((x) => `<div class="a-card flex flex-wrap items-center gap-3 text-xs py-3"><span class="text-slate-500">${esc(x.atText)}</span>
        <b dir="ltr" class="text-white">${esc(x.actor)}</b><span class="chip" dir="ltr">${esc(x.action)}</span><span dir="ltr" class="text-slate-400 truncate">${esc(x.target)}</span></div>`).join("") : empty();
    };
    root.oninput = (e) => { if (e.target.id === "auq") { q = e.target.value.trim().toLowerCase(); draw(); } };
    return subscribe("audit", draw);
  }
};
