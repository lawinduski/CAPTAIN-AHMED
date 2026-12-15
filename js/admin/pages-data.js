// Dashboard pages that show customer data: overview, bookings, registrations, visas, messages.
import { db, state, can, nowStr, randomCode } from "../core.js";
import { doc, setDoc, updateDoc, deleteDoc, writeBatch, runTransaction }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { store, subscribe, logAction } from "./store.js";
import { $, $$, ic, esc, val, toast, fail, confirmBox, csv, waLink, siteUrl, empty, searchBox } from "./ui.js";

const isNew = (x) => (x.status || "new") === "new";
const BOOKING_STATUS = { new: "نوو", contacted: "پەیوەندی پێ هاتە کرن", done: "تەمام بوو", rejected: "ڕەتکرا" };
const MESSAGE_STATUS = { new: "نوو", read: "هاتە خواندن" };
const V_STATUS = { submitted: "وەرگرتن و ئامادەکرن", embassy: "گەهشتییە بالیۆزخانێ", approved: "دەرچوو (Approved)", rejected: "ڕەتکرا" };
const options = (map, cur) => Object.entries(map).map(([k, l]) => `<option value="${k}" ${k === cur ? "selected" : ""}>${l}</option>`).join("");
const grid = "grid grid-cols-1 lg:grid-cols-2 gap-4";

// A person who sends spam is blocked by device and by phone number
async function banPerson(name, phone, deviceId) {
  if (!(await confirmBox(`ئەرێ دڤێت (${name}) باند بکەی؟ نەشێت چ نامە یان حجزێن دی فرێکەت.`))) return;
  try {
    for (const id of [deviceId, String(phone || "").replace(/\s+/g, "")].filter(Boolean)) {
      await setDoc(doc(db, "banned_users", id.replace(/\//g, "")), { label: `${name} (${phone})`, bannedAt: nowStr() });
    }
    logAction("ban", name);
    toast("هاتە باندکرن.");
  } catch (e) { fail(e); }
}

/* ================= overview ================= */
export const overview = {
  mount(root) {
    root.innerHTML = `<div id="ovStats" class="grid grid-cols-2 lg:grid-cols-4 gap-4"></div>
      <div id="ovRecentBox" class="a-card space-y-3 hidden"><h3 class="view-title">داخوازیێن دوماهیێ</h3><div id="ovRecent" class="space-y-2"></div></div>
      <div id="ovQr" class="a-card flex flex-wrap items-center gap-5 hidden">
        <div id="qrBox" class="bg-white p-2 rounded-xl"></div>
        <div class="space-y-2"><h3 class="view-title">QR Code یێ وێبسایتی</h3><p class="text-xs text-slate-400">ل سەر کارت و پۆستەران بکار بینە.</p>
        <button id="qrDl" class="a-btn gold">${ic("download", "ic-sm")} داگرتن (PNG)</button></div></div>`;
    const tile = (n, label, to) => `<a href="#/${to}" class="stat"><b>${n}</b><span>${label}</span></a>`;
    const draw = () => {
      const t = [];
      if (can("bookings")) {
        t.push(tile(store.bookings.filter((b) => b.portal !== "institute" && isNew(b)).length, "حجزێن نوو (گەشت و ڤیزا)", "bookings"));
        t.push(tile(store.bookings.filter((b) => b.portal === "institute" && isNew(b)).length, "ناڤتۆمارکرنێن نوو (C.G.T)", "registrations"));
      }
      if (can("messages")) t.push(tile(store.messages.filter(isNew).length, "نامەیێن نوو", "messages"));
      if (can("visas")) {
        t.push(tile(store.visas.length, "هەمی مەلەفێن ڤیزایێ", "visas"));
        t.push(tile(store.visas.filter((v) => !["approved", "rejected"].includes(v.status)).length, "مەلەفێن د پرۆسێ دا", "visas"));
      }
      $("#ovStats").innerHTML = t.join("");
      const recent = store.bookings.slice(0, 6);
      $("#ovRecentBox").classList.toggle("hidden", !recent.length);
      $("#ovRecent").innerHTML = recent.map((b) => `<a href="#/${b.portal === "institute" ? "registrations" : "bookings"}" class="flex items-center justify-between gap-3 bg-slate-800/50 rounded-xl p-3 text-xs">
        <span class="font-extrabold text-white truncate">${esc(b.name)}</span><span class="text-amber-400 truncate">${esc(b.serviceLabel)}</span>${isNew(b) ? '<span class="chip new">نوو</span>' : ""}</a>`).join("");
    };
    const unsubs = ["bookings", "messages", "visas"].map((k) => subscribe(k, draw));
    if (window.QRCode) {
      $("#ovQr").classList.remove("hidden");
      new QRCode($("#qrBox"), { text: siteUrl(), width: 160, height: 160, colorDark: "#0b1120", colorLight: "#ffffff" });
      $("#qrDl").onclick = () => {
        const c = $("#qrBox canvas"), img = $("#qrBox img");
        const a = document.createElement("a");
        a.href = c ? c.toDataURL("image/png") : img.src;
        a.download = "captain-ahmed-qr.png";
        a.click();
      };
    }
    return () => unsubs.forEach((u) => u());
  }
};

/* ================= bookings (travel) and registrations (C.G.T) ================= */
function bookingsPage(institute) {
  return {
    mount(root) {
      let q = "", st = "all", pending = false;
      root.innerHTML = `<div class="flex flex-wrap gap-3 items-center">${searchBox("bq", "گەڕان ب ناڤ، مۆبایل یان خزمەتگوزاری...")}
        <select id="bst" class="a-input w-auto"><option value="all">هەمی دۆخان</option>${options(BOOKING_STATUS, "")}</select>
        <button id="bexp" class="a-btn">${ic("download", "ic-sm")} Excel</button></div><div id="blist" class="${grid}"></div>`;
      const rows = () => store.bookings.filter((b) => (b.portal === "institute") === institute)
        .filter((b) => (st === "all" || (b.status || "new") === st) && (!q || [b.name, b.phone, b.serviceLabel, b.details].join(" ").toLowerCase().includes(q)));
      const card = (b) => `<article class="a-card space-y-3" data-id="${esc(b.id)}">
        <div class="flex items-start justify-between gap-2"><div class="min-w-0"><h4 class="font-extrabold text-white text-sm truncate">${esc(b.name)}</h4><p class="text-[11px] text-slate-500">${esc(b.submittedAt)}</p></div>${isNew(b) ? '<span class="chip new">نوو</span>' : ""}</div>
        <div class="text-xs font-bold text-amber-400">${esc(b.serviceLabel)}</div>
        <div class="text-xs text-slate-300 bg-slate-800/60 rounded-xl p-2.5 leading-relaxed">${esc(b.details)}</div>
        <textarea data-note rows="2" maxlength="500" placeholder="تێبینیا ناڤخۆیی (کەس ژ دەرڤە نابینیت)..." class="a-input">${esc(b.adminNote || "")}</textarea>
        <div class="flex flex-wrap items-center gap-2">
          <a href="tel:${esc(b.phone)}" dir="ltr" class="a-btn">${ic("phone", "ic-sm")} ${esc(b.phone)}</a>
          <a href="${esc(waLink(b.phone, `سڵاڤ ${b.name}، داخوازییا تە گەهشت. ئەم دێ ب تە ڕا پەیوەندیێ کەین.`))}" target="_blank" rel="noopener" class="a-btn wa">${ic("message", "ic-sm")} WhatsApp</a>
          <select data-st class="a-input w-auto">${options(BOOKING_STATUS, b.status || "new")}</select>
          ${can("bans") ? `<button data-act="ban" class="a-btn danger" title="Ban">${ic("ban", "ic-sm")}</button>` : ""}
          <button data-act="del" class="a-btn danger" title="Delete">${ic("trash", "ic-sm")}</button>
        </div></article>`;
      const draw = () => {
        if (root.contains(document.activeElement) && document.activeElement.matches("textarea")) { pending = true; return; }
        pending = false;
        const r = rows();
        $("#blist").innerHTML = r.length ? r.map(card).join("") : `<div class="col-span-full">${empty()}</div>`;
      };
      root.addEventListener("focusout", () => { if (pending) setTimeout(draw, 0); });
      root.oninput = (e) => { if (e.target.id === "bq") { q = e.target.value.trim().toLowerCase(); draw(); } };
      root.onchange = async (e) => {
        const id = e.target.closest("[data-id]")?.dataset.id;
        try {
          if (e.target.id === "bst") { st = e.target.value; draw(); }
          else if (e.target.matches("[data-st]")) { await updateDoc(doc(db, "bookings", id), { status: e.target.value }); logAction("booking.status:" + e.target.value, id); toast("هاتە خەزنکرن."); }
          else if (e.target.matches("[data-note]")) { await updateDoc(doc(db, "bookings", id), { adminNote: e.target.value.trim() }); toast("تێبینی هاتە خەزنکرن."); }
        } catch (err) { fail(err); }
      };
      root.onclick = async (e) => {
        if (e.target.closest("#bexp")) {
          return csv("bookings.csv", ["بەروار", "ناڤ", "مۆبایل", "خزمەتگوزاری", "وردەکاری", "دۆخ", "تێبینی"],
            rows().map((b) => [b.submittedAt, b.name, b.phone, b.serviceLabel, b.details, BOOKING_STATUS[b.status || "new"], b.adminNote]));
        }
        const act = e.target.closest("[data-act]");
        if (!act) return;
        const b = store.bookings.find((x) => x.id === act.closest("[data-id]").dataset.id);
        if (act.dataset.act === "ban") return banPerson(b.name, b.phone, b.deviceId);
        if (await confirmBox(`داخوازییا (${b.name}) بهێتە ژێبرن؟`)) {
          try { await deleteDoc(doc(db, "bookings", b.id)); logAction("booking.delete", b.id); toast("هاتە ژێبرن."); } catch (err) { fail(err); }
        }
      };
      return subscribe("bookings", draw);
    }
  };
}
export const bookings = bookingsPage(false);
export const registrations = bookingsPage(true);

/* ================= visas ================= */
const norm = (s) => (V_STATUS[s] ? s : s === "embassy" ? "embassy" : "submitted");
const pubCopy = (v) => ({ status: v.status, country: v.country, note: v.note || "", updatedAt: v.updatedAt });

export const visas = {
  mount(root) {
    let editing = null, q = "", st = "all";
    const sel = new Set();
    root.innerHTML = `
      <div class="a-card space-y-4">
        <h3 class="view-title" id="vTitle">مەلەفەکێ نوو</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <label class="a-label"><span>ناڤێ تەمامێ کڕیاری *</span><input id="vName" class="a-input" maxlength="80"></label>
          <label class="a-label"><span>ژمارا مۆبایلێ *</span><input id="vPhone" class="a-input" dir="ltr" type="tel" maxlength="20"></label>
          <label class="a-label"><span>تەمەن *</span><input id="vAge" class="a-input" type="number" min="1" max="120" inputmode="numeric"></label>
          <label class="a-label"><span>وەلات / جۆرێ ڤیزایێ</span><input id="vCountry" class="a-input" maxlength="80" placeholder="ئەڵمانیا / شینگن..."></label>
          <label class="a-label"><span>دۆخ</span><select id="vStatus" class="a-input">${options(V_STATUS, "submitted")}</select></label>
          <label class="a-label"><span>تێبینی بۆ کڕیاری (دیار دبیت)</span><input id="vNote" class="a-input" maxlength="300"></label>
          <label class="a-label sm:col-span-2 lg:col-span-3"><span>تێبینیا ناڤخۆیی (کڕیار نابینیت)</span><textarea id="vInternal" rows="2" maxlength="1000" class="a-input"></textarea></label>
        </div>
        <p class="text-[11px] text-slate-400">کۆد ب خۆکار دروست دبیت: نەدووبارە دبیت و بۆ ئێک کەسی بتنێ یە. کڕیار تەنها دۆخ و تێبینیێ دبینیت.</p>
        <div class="flex flex-wrap gap-2"><button id="vSave" class="a-btn gold">${ic("check", "ic-sm")} خەزنکرن</button><button id="vReset" class="a-btn">پاشگەزبوون</button></div>
        <div id="vDone" class="hidden rounded-2xl border border-emerald-500/40 p-4 space-y-3"></div>
      </div>
      <div class="a-card space-y-3">
        <div class="flex flex-wrap gap-3 items-center">${searchBox("vq", "گەڕان ب کۆد، ناڤ یان ژمارە...")}
          <select id="vst" class="a-input w-auto"><option value="all">هەمی دۆخان</option>${options(V_STATUS, "")}</select>
          <button id="vExp" class="a-btn">${ic("download", "ic-sm")} Excel</button>
          <button id="vSync" class="a-btn" title="بۆ مەلەفێن بەری ڤێ نوێکرنێ">هاوکاتکرنا مەلەفێن کەڤن</button></div>
        <div class="flex flex-wrap gap-2 items-center border-t border-slate-800 pt-3">
          <button id="vAll" class="a-btn">هەلبژارتنا هەمیان</button>
          <select id="bSt" class="a-input w-auto">${options(V_STATUS, "approved")}</select>
          <input id="bNote" class="a-input flex-1 min-w-[10rem]" maxlength="300" placeholder="تێبینی (ئارەزوومەندانە)">
          <button id="bApply" class="a-btn gold">گوهۆڕین ل سەر هەلبژارتیان</button></div>
      </div>
      <div id="vList" class="space-y-3"></div>`;

    const list = () => store.visas.filter((v) => (st === "all" || norm(v.status) === st) && (!q || `${v.code} ${v.name} ${v.phone}`.toLowerCase().includes(q)));
    const chip = (s) => `<span class="chip ${s === "approved" ? "ok" : s === "rejected" ? "new" : ""}">${esc(V_STATUS[norm(s)])}</span>`;
    const row = (v) => `<div class="a-card space-y-2" data-code="${esc(v.code)}">
      <div class="flex flex-wrap items-center gap-3"><input type="checkbox" data-sel class="w-4 h-4 accent-amber-500" ${sel.has(v.code) ? "checked" : ""}>
        <b dir="ltr" class="text-amber-400 text-sm">${esc(v.code)}</b><span class="font-extrabold text-white text-sm">${esc(v.name)}</span>${chip(v.status)}</div>
      <div class="text-xs text-slate-400 flex flex-wrap gap-x-4 gap-y-1"><span dir="ltr">${esc(v.phone || "-")}</span><span>تەمەن: ${esc(v.age ?? "-")}</span><span>${esc(v.country)}</span><span>${esc(v.updatedAt || "")}</span></div>
      ${v.note ? `<p class="text-xs text-slate-300 bg-slate-800/60 rounded-xl p-2">${esc(v.note)}</p>` : ""}
      <div class="flex flex-wrap gap-2"><button data-act="edit" class="a-btn">${ic("edit", "ic-sm")} دەستکاری</button>
        <button data-act="copy" class="a-btn">کۆپیکرنا کۆدی</button><button data-act="hist" class="a-btn">${ic("history", "ic-sm")} مێژوو</button>
        ${can("visas") ? `<button data-act="del" class="a-btn danger">${ic("trash", "ic-sm")}</button>` : ""}</div>
      <div data-hist class="hidden text-xs text-slate-400 space-y-1 border-t border-dashed border-slate-700 pt-2"></div></div>`;
    const draw = () => { const l = list(); $("#vList").innerHTML = l.length ? l.map(row).join("") : empty(); };

    const reset = () => {
      editing = null;
      ["vName", "vPhone", "vAge", "vCountry", "vNote", "vInternal"].forEach((i) => { $("#" + i).value = ""; });
      $("#vStatus").value = "submitted";
      $("#vTitle").textContent = "مەلەفەکێ نوو";
    };

    async function save() {
      const name = val("vName"), phone = val("vPhone").replace(/\s+/g, ""), age = Number(val("vAge"));
      const country = val("vCountry") || "ئەلمانیا / ئەورۆپا", status = val("vStatus"), note = val("vNote"), internalNote = val("vInternal");
      if (name.length < 2) return toast("ناڤێ کڕیاری بنڤیسە.", "bad");
      if (!/^\+?[\d-]{7,18}$/.test(phone)) return toast("ژمارا مۆبایلێ ڕاست نینە.", "bad");
      if (!(age >= 1 && age <= 120)) return toast("تەمەنێ ڕاست بنڤیسە.", "bad");
      const at = nowStr(), entry = { status, at, by: state.me.email };
      $("#vSave").disabled = true;
      try {
        if (editing) {
          const { id, ...old } = store.visas.find((v) => v.code === editing);
          const history = [...(old.statusHistory || []), ...(old.status !== status ? [entry] : [])].slice(-20);
          const v = { ...old, name, phone, age, country, status, note, internalNote, updatedAt: at, statusHistory: history };
          const batch = writeBatch(db);
          batch.set(doc(db, "visas", editing), v);
          batch.set(doc(db, "visa_public", editing), pubCopy(v));
          await batch.commit();
          logAction("visa.update:" + status, editing);
          reset();
          toast("هاتە خەزنکرن.");
        } else {
          const dup = store.visas.find((v) => v.phone === phone);
          if (dup && !(await confirmBox(`ب ڤێ ژمارێ پێشتر مەلەفەک هەیە (${dup.name} - ${dup.code}). مەلەفەکێ نوو دروست بکەم؟`))) return;
          const base = { name, phone, age, country, status, note, internalNote, createdAt: Date.now(), createdBy: state.me.email, updatedAt: at, statusHistory: [entry] };
          let code = null;
          for (let i = 0; i < 6 && !code; i++) { // a new random code; it is never used twice
            const c = randomCode();
            code = await runTransaction(db, async (tx) => {
              const ref = doc(db, "visas", c);
              if ((await tx.get(ref)).exists()) return null;
              tx.set(ref, { ...base, code: c });
              tx.set(doc(db, "visa_public", c), pubCopy(base));
              return c;
            });
          }
          if (!code) throw new Error("code");
          logAction("visa.create", code);
          const msg = `سڵاڤ ${name}، کۆدێ مەلەفێ تە یێ ڤیزایێ: ${code}\nب ڤی کۆدی ڕەوشا مەلەفێ خۆ ببینە: ${siteUrl()}#/track`;
          const box = $("#vDone");
          box.innerHTML = `<div class="text-xs text-slate-400">کۆدێ مەلەفی (بدە کڕیاری):</div><div dir="ltr" class="text-2xl font-extrabold text-amber-400 tracking-widest">${esc(code)}</div>
            <div class="flex flex-wrap gap-2"><button data-act="copy-done" data-code="${esc(code)}" class="a-btn">کۆپیکرن</button>
            <a class="a-btn wa" href="${esc(waLink(phone, msg))}" target="_blank" rel="noopener">${ic("message", "ic-sm")} بۆ کڕیاری بنێرە ب WhatsApp</a></div>`;
          box.classList.remove("hidden");
          reset();
        }
      } catch (e) { fail(e); } finally { $("#vSave").disabled = false; }
    }

    root.oninput = (e) => { if (e.target.id === "vq") { q = e.target.value.trim().toLowerCase(); draw(); } };
    root.onchange = (e) => {
      if (e.target.id === "vst") { st = e.target.value; draw(); }
      else if (e.target.matches("[data-sel]")) { const c = e.target.closest("[data-code]").dataset.code; e.target.checked ? sel.add(c) : sel.delete(c); }
    };
    root.onclick = async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.id === "vSave") return save();
      if (b.id === "vReset") return reset();
      if (b.dataset.act === "copy-done") { navigator.clipboard?.writeText(b.dataset.code); return toast("کۆپی بوو."); }
      if (b.id === "vAll") { list().forEach((v) => sel.add(v.code)); return draw(); }
      if (b.id === "vExp") {
        return csv("visas.csv", ["کۆد", "ناڤ", "مۆبایل", "تەمەن", "وەلات/جۆر", "دۆخ", "تێبینی", "نوێکرنەوە"],
          list().map((v) => [v.code, v.name, v.phone, v.age, v.country, V_STATUS[norm(v.status)], v.note, v.updatedAt]));
      }
      if (b.id === "vSync") {
        try {
          for (let i = 0; i < store.visas.length; i += 400) {
            const batch = writeBatch(db);
            store.visas.slice(i, i + 400).forEach((v) => batch.set(doc(db, "visa_public", v.code), pubCopy(v)));
            await batch.commit();
          }
          logAction("visa.sync", store.visas.length + " files");
          return toast(`${store.visas.length} مەلەف هاتنە هاوکاتکرن.`);
        } catch (err) { return fail(err); }
      }
      if (b.id === "bApply") {
        const codes = [...sel].filter((c) => store.visas.some((v) => v.code === c)).slice(0, 200);
        if (!codes.length) return toast("ل سەرەتا مەلەفان هەلبژێرە.", "bad");
        const status = $("#bSt").value, note = $("#bNote").value.trim(), at = nowStr();
        try {
          const batch = writeBatch(db);
          codes.forEach((c) => {
            const { id, ...old } = store.visas.find((v) => v.code === c);
            const v = { ...old, status, updatedAt: at, ...(note ? { note } : {}), statusHistory: [...(old.statusHistory || []), { status, at, by: state.me.email }].slice(-20) };
            batch.set(doc(db, "visas", c), v);
            batch.set(doc(db, "visa_public", c), pubCopy(v));
          });
          await batch.commit();
          logAction("visa.bulk:" + status, codes.length + " files");
          sel.clear(); $("#bNote").value = "";
          return toast(`ڕەوشا ${codes.length} مەلەفان هاتە گوهۆڕین.`);
        } catch (err) { return fail(err); }
      }
      const item = b.closest("[data-code]");
      if (!item) return;
      const code = item.dataset.code, v = store.visas.find((x) => x.code === code);
      if (b.dataset.act === "edit") {
        editing = code;
        $("#vName").value = v.name || ""; $("#vPhone").value = v.phone || ""; $("#vAge").value = v.age ?? "";
        $("#vCountry").value = v.country || ""; $("#vStatus").value = norm(v.status); $("#vNote").value = v.note || ""; $("#vInternal").value = v.internalNote || "";
        $("#vTitle").textContent = "دەستکاریکرنا مەلەفی: " + code;
        $("#vDone").classList.add("hidden");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (b.dataset.act === "copy") { navigator.clipboard?.writeText(code); toast("کۆپی بوو."); }
      else if (b.dataset.act === "hist") {
        const box = item.querySelector("[data-hist]");
        box.classList.toggle("hidden");
        box.innerHTML = (v.statusHistory || []).slice().reverse().map((h) => `<div>${esc(h.at)} | ${esc(V_STATUS[norm(h.status)])} | <span dir="ltr">${esc(h.by)}</span></div>`).join("") || "چ مێژوو نینە.";
      } else if (b.dataset.act === "del" && await confirmBox(`مەلەفێ (${code}) بهێتە ژێبرن؟`)) {
        try {
          const batch = writeBatch(db);
          batch.delete(doc(db, "visas", code)); batch.delete(doc(db, "visa_public", code));
          await batch.commit(); logAction("visa.delete", code); toast("هاتە ژێبرن.");
        } catch (err) { fail(err); }
      }
    };
    return subscribe("visas", draw);
  }
};

/* ================= messages ================= */
export const messages = {
  mount(root) {
    let q = "", st = "all";
    root.innerHTML = `<div class="flex flex-wrap gap-3 items-center">${searchBox("mq", "گەڕان ب ناڤ، مۆبایل یان ناڤەڕۆکی...")}
      <select id="mst" class="a-input w-auto"><option value="all">هەمی دۆخان</option>${options(MESSAGE_STATUS, "")}</select>
      <button id="mexp" class="a-btn">${ic("download", "ic-sm")} Excel</button></div><div id="mlist" class="${grid}"></div>`;
    const rows = () => store.messages.filter((m) => (st === "all" || (m.status || "new") === st) && (!q || [m.name, m.phone, m.content].join(" ").toLowerCase().includes(q)));
    const hasPhone = (m) => /\d{7}/.test(m.phone || "");
    const card = (m) => `<article class="a-card space-y-3" data-id="${esc(m.id)}">
      <div class="flex items-start justify-between gap-2"><div class="min-w-0"><h4 class="font-extrabold text-white text-sm truncate">${esc(m.name)}</h4><p class="text-[11px] text-slate-500"><span dir="ltr">${esc(m.phone)}</span> | ${esc(m.submittedAt)}</p></div>${isNew(m) ? '<span class="chip new">نوو</span>' : ""}</div>
      <p class="text-xs text-slate-300 bg-slate-800/60 rounded-xl p-2.5 leading-relaxed">${esc(m.content)}</p>
      <div class="flex flex-wrap items-center gap-2">
        ${hasPhone(m) ? `<a href="${esc(waLink(m.phone, `سڵاڤ ${m.name}، سوپاس بۆ نامەیا تە.`))}" target="_blank" rel="noopener" class="a-btn wa">${ic("message", "ic-sm")} WhatsApp</a>` : ""}
        <select data-st class="a-input w-auto">${options(MESSAGE_STATUS, m.status || "new")}</select>
        ${can("bans") ? `<button data-act="ban" class="a-btn danger">${ic("ban", "ic-sm")}</button>` : ""}
        <button data-act="del" class="a-btn danger">${ic("trash", "ic-sm")}</button></div></article>`;
    const draw = () => { const r = rows(); $("#mlist").innerHTML = r.length ? r.map(card).join("") : `<div class="col-span-full">${empty()}</div>`; };
    root.oninput = (e) => { if (e.target.id === "mq") { q = e.target.value.trim().toLowerCase(); draw(); } };
    root.onchange = async (e) => {
      if (e.target.id === "mst") { st = e.target.value; return draw(); }
      if (!e.target.matches("[data-st]")) return;
      try { await updateDoc(doc(db, "messages", e.target.closest("[data-id]").dataset.id), { status: e.target.value }); toast("هاتە خەزنکرن."); } catch (err) { fail(err); }
    };
    root.onclick = async (e) => {
      if (e.target.closest("#mexp")) return csv("messages.csv", ["بەروار", "ناڤ", "مۆبایل", "نامە", "دۆخ"], rows().map((m) => [m.submittedAt, m.name, m.phone, m.content, MESSAGE_STATUS[m.status || "new"]]));
      const act = e.target.closest("[data-act]");
      if (!act) return;
      const m = store.messages.find((x) => x.id === act.closest("[data-id]").dataset.id);
      if (act.dataset.act === "ban") return banPerson(m.name, m.phone, m.deviceId);
      if (await confirmBox(`نامەیا (${m.name}) بهێتە ژێبرن؟`)) {
        try { await deleteDoc(doc(db, "messages", m.id)); logAction("message.delete", m.id); toast("هاتە ژێبرن."); } catch (err) { fail(err); }
      }
    };
    return subscribe("messages", draw);
  }
};
