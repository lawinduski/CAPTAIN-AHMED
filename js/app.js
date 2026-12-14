// PUBLIC SITE: offers, booking (database + WhatsApp), messages, visa tracking.
import { db, state, can, $, esc, nowStr, safeUrl } from "./core.js";
import { collection, addDoc, doc, getDoc, query, orderBy, onSnapshot }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { t, lang, initLang } from "./i18n.js";

const WA_NUMBER = CA_CONFIG.whatsapp; // set in js/ui.js
const phoneOk = (p) => /^\+?[\d-]{7,18}$/.test(p.replace(/\s+/g, ""));

// Device id: used by the admin to block spammers
let deviceId = localStorage.getItem("ca_device_id");
if (!deviceId) {
  deviceId = "DEV-" + Math.random().toString(36).substring(2, 10).toUpperCase();
  localStorage.setItem("ca_device_id", deviceId);
}

/* ---------------- anti-spam ---------------- */
function showAlert(boxId, text) {
  const box = $(boxId);
  box.textContent = text;
  box.classList.remove("hidden");
}

const cooldownLeft = () => Math.max(0, 10 - Math.floor((Date.now() - Number(localStorage.getItem("ca_last_submit_ts") || 0)) / 1000));

async function isBanned(phone) {
  try {
    const ids = [deviceId];
    const p = phone.replace(/\s+/g, "");
    if (p) ids.push(p);
    const snaps = await Promise.all(ids.map((id) => getDoc(doc(db, "banned_users", id))));
    return snaps.some((s) => s.exists());
  } catch { return false; }
}

function startCooldownLockout(btnId, alertBoxId) {
  localStorage.setItem("ca_last_submit_ts", String(Date.now()));
  const btn = $(btnId);
  const origText = btn.textContent;
  btn.disabled = true;
  btn.classList.add("opacity-50", "cursor-not-allowed");
  let sec = 10;
  showAlert(alertBoxId, t("js.sent_ok", { sec }));
  const timer = setInterval(() => {
    sec--;
    if (sec <= 0) {
      clearInterval(timer);
      btn.disabled = false;
      btn.classList.remove("opacity-50", "cursor-not-allowed");
      btn.textContent = origText;
      $(alertBoxId).classList.add("hidden");
    } else {
      btn.textContent = t("js.wait_btn", { sec });
      showAlert(alertBoxId, t("js.sent_wait", { sec }));
    }
  }, 1000);
}

/* ---------------- booking: save in the database, then open WhatsApp ---------------- */
async function saveBookingAndOpenWhatsApp(data, whatsappWindow) {
  try {
    await Promise.race([addDoc(collection(db, "bookings"), data), new Promise((r) => setTimeout(r, 6000))]);
  } catch (err) {
    if (whatsappWindow) whatsappWindow.close();
    alert(t("js.save_failed"));
    throw err;
  }
  // The staff read WhatsApp messages in Kurdish, so this text is always Kurdish.
  const title = data.portal === "institute" ? "دڤێت ناڤێ خۆ ل کۆرسەکێ تۆمار بکەم" : "دڤێت حجزەکێ بکەم";
  const text = `سڵاڤ 👋\n${title}\n\n👤 ناڤ: ${data.name}\n📞 مۆبایل: ${data.phone}\n📌 خزمەتگوزاری: ${data.serviceLabel}\n📝 وردەکاری: ${data.details}`;
  const url = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
  if (whatsappWindow) whatsappWindow.location.href = url; else window.location.href = url;
}

window.submitBooking = async (portalType) => {
  const travel = portalType === "travel";
  const name = $(travel ? "trvName" : "cgtName").value.trim().slice(0, 80);
  const phone = $(travel ? "trvPhone" : "cgtPhone").value.trim();
  if (name.length < 2 || !phone) return alert(t("js.need_name_phone"));
  if (!phoneOk(phone)) return alert(t("js.bad_phone"));
  const wait = cooldownLeft();
  if (wait) return showAlert("bookingSpamAlert", t("js.spam_wait", { sec: wait }));

  const w = window.open("", "_blank"); // opened now, while the tap is fresh, so phones do not block it
  if (await isBanned(phone)) {
    if (w) w.close();
    return showAlert("bookingSpamAlert", t("js.banned"));
  }
  $("bookingSpamAlert").classList.add("hidden");

  let serviceLabel, details;
  if (travel) {
    const type = $("trvServiceType").value;
    if (type === "ausbildung" || type === "work_permit") {
      serviceLabel = type === "ausbildung" ? "🇩🇪 ئاوسبیلدونگ (Ausbildung)" : "💼 ئاقاما کارێ ئەلمانیا";
      details = `ژی: ${$("trvAge").value.trim() || "دیارنەکری"} سال | باوەرنامە: ${$("trvEducation").value} | ئەلمانی: ${$("trvGermanLevel").value} | بوار: ${$("trvField").value.trim() || "گشتی"}`;
    } else {
      serviceLabel = type === "family_reunion" ? "👨‍👩‍👧‍👦 لەم شەمل (کۆمکرنا خێزانێ)" : "✈️ گەشت، ڤیزا یان بلیت";
      details = `مەبەست: ${$("trvDestination").value.trim() || "دیارنەکری"} | پاسپۆرت: ${$("trvPassport").value}`;
    }
  } else {
    serviceLabel = $("cgtCourse").value;
    details = `شێواز: ${$("cgtMode").value} | دەم: ${$("cgtTime").value}`;
  }

  await saveBookingAndOpenWhatsApp({
    portal: portalType, name, phone: phone.replace(/\s+/g, ""), serviceLabel, details: details.slice(0, 700),
    deviceId, submittedAt: nowStr(), createdAt: Date.now(), status: "new"
  }, w);

  (travel ? ["trvName", "trvPhone", "trvAge", "trvField", "trvDestination"] : ["cgtName", "cgtPhone"]).forEach((id) => { $(id).value = ""; });
  startCooldownLockout(travel ? "btnSubmitTravel" : "btnSubmitInstitute", "bookingSpamAlert");
};

/* ---------------- contact / feedback message ---------------- */
window.submitFeedbackMessage = async () => {
  const name = $("msgSenderName").value.trim().slice(0, 80);
  const phone = $("msgSenderPhone").value.trim();
  const content = $("msgContent").value.trim();
  if (name.length < 2 || content.length < 2) return alert(t("js.need_name_msg"));
  if (phone && !phoneOk(phone)) return alert(t("js.bad_phone"));
  const wait = cooldownLeft();
  if (wait) return showAlert("msgSpamAlert", t("js.spam_wait", { sec: wait }));
  if (await isBanned(phone)) return showAlert("msgSpamAlert", t("js.banned"));

  try {
    await addDoc(collection(db, "messages"), {
      name, phone: phone.replace(/\s+/g, "") || "بێ ژمارە", content: content.slice(0, 1000),
      deviceId, submittedAt: nowStr(), createdAt: Date.now()
    });
  } catch { return alert(t("js.save_failed")); }
  ["msgSenderName", "msgSenderPhone", "msgContent"].forEach((id) => { $(id).value = ""; });
  startCooldownLockout("btnSubmitMsg", "msgSpamAlert");
};

/* ---------------- visa tracking: reads ONLY the public status copy (no names, no phones) ---------------- */
const STATUS_COLOR = { submitted: "text-amber-400", embassy: "text-sky-400", approved: "text-emerald-400", rejected: "text-rose-400" };

window.checkVisaStatus = async () => {
  const code = $("trackCodeInput").value.trim().toUpperCase();
  const box = $("visaTrackResult");
  if (!code) return alert(t("js.need_code"));
  box.classList.remove("hidden");
  box.innerHTML = `<p class="text-xs text-slate-400">${esc(t("js.checking"))}</p>`;
  try {
    const snap = /^[A-Z0-9-]{3,24}$/.test(code) ? await getDoc(doc(db, "visa_public", code)) : null;
    if (!snap || !snap.exists()) {
      box.innerHTML = `<p class="text-sm font-extrabold text-rose-400">${esc(t("js.not_found", { code }))}</p>`;
      return;
    }
    const v = snap.data();
    const key = STATUS_COLOR[v.status] ? v.status : "submitted";
    box.innerHTML = `
      <div class="text-xs text-slate-400">${esc(t("js.type"))}: <strong class="text-amber-300">${esc(v.country)}</strong></div>
      <div class="text-base sm:text-lg font-extrabold ${STATUS_COLOR[key]} py-1">${esc(t("st." + key))}</div>
      ${v.note ? `<p class="text-xs bg-slate-800 p-2.5 rounded-xl text-slate-200 border border-slate-700">📌 ${esc(t("js.note"))}: ${esc(v.note)}</p>` : ""}
      <div class="text-[10px] text-slate-500">${esc(t("js.updated"))}: ${esc(v.updatedAt || "")}</div>`;
  } catch {
    box.innerHTML = `<p class="text-sm font-extrabold text-rose-400">${esc(t("js.track_error"))}</p>`;
  }
};

/* ---------------- offers (travel groups and courses) ---------------- */
// Offers can hold optional title_ar / title_en / desc_ar / desc_en / duration_ar / duration_en; Kurdish is the fallback.
const field = (item, k) => item[`${k}_${lang()}`] || item[k] || "";

function offerCard(id, item) {
  const hasDiscount = item.discountPrice && String(item.discountPrice).trim() !== "";
  const portal = item.category === "travel" ? "travel" : "institute";
  const title = field(item, "title");
  return `
    <div class="glass rounded-2xl overflow-hidden border border-slate-800 card-hover flex flex-col justify-between relative">
      <span class="absolute top-3 left-3 z-10 bg-slate-950/85 text-amber-400 text-[11px] font-bold px-2.5 py-1 rounded-lg border border-amber-500/30">${esc(field(item, "duration"))}</span>
      ${hasDiscount ? `<span class="absolute top-3 right-3 z-10 bg-rose-600 text-white text-[11px] font-extrabold px-2.5 py-1 rounded-lg">${esc(t("js.discount"))}</span>` : ""}
      <div>
        <img src="${esc(safeUrl(item.image))}" alt="${esc(title)}" loading="lazy" class="w-full h-44 object-cover">
        <div class="p-4 space-y-1.5">
          <h4 class="font-extrabold text-white text-base">${esc(title)}</h4>
          <p class="text-xs text-slate-400 leading-relaxed">${esc(field(item, "desc"))}</p>
        </div>
      </div>
      <div class="p-4 pt-0 space-y-2">
        <div class="flex items-center justify-between border-t border-slate-800 pt-3">
          <div>${hasDiscount
            ? `<span class="text-xs text-slate-500 line-through block">${esc(item.price)}</span><span class="text-lg font-extrabold text-emerald-400">${esc(item.discountPrice)}</span>`
            : `<span class="text-lg font-extrabold text-amber-400">${esc(item.price)}</span>`}</div>
          <button data-book="${portal}" data-title="${esc(item.title)}" class="px-3.5 py-2 rounded-xl gold-bg text-slate-950 font-extrabold text-xs">${esc(t("js.book"))}</button>
        </div>
        ${can("offers") ? `
          <div class="grid grid-cols-2 gap-2 pt-1">
            <button data-offer-edit="${esc(id)}" class="py-1.5 rounded-lg bg-sky-500/20 text-sky-400 text-xs font-bold">✏️ دەستکاری</button>
            <button data-offer-del="${esc(id)}" class="py-1.5 rounded-lg bg-rose-500/20 text-rose-400 text-xs font-bold">🗑️ ژێبرن</button>
          </div>` : ""}
      </div>
    </div>`;
}

function renderOffers() {
  const grids = { travel: $("travelGrid"), institute: $("instituteGrid") };
  const html = { travel: "", institute: "" };
  Object.entries(state.offers).forEach(([id, item]) => { html[item.category === "travel" ? "travel" : "institute"] += offerCard(id, item); });
  for (const k of ["travel", "institute"]) {
    grids[k].innerHTML = html[k] || `<p class="text-xs text-slate-400 col-span-full text-center py-6">${esc(t("js.no_offers"))}</p>`;
  }
}

document.addEventListener("click", (e) => {
  const book = e.target.closest("[data-book]");
  if (book) return openBookingWithCard(book.dataset.book, book.dataset.title);
  const edit = e.target.closest("[data-offer-edit]");
  if (edit) return window.editFirestoreItem?.(edit.dataset.offerEdit);
  const del = e.target.closest("[data-offer-del]");
  if (del) window.deleteFirestoreItem?.(del.dataset.offerDel);
});

document.addEventListener("ca-session", renderOffers); // admin signed in or out
document.addEventListener("langchange", renderOffers);

await initLang();
onSnapshot(query(collection(db, "offers"), orderBy("createdAt", "desc")), (snapshot) => {
  state.offers = {};
  snapshot.forEach((d) => { state.offers[d.id] = d.data(); });
  renderOffers();
}, (err) => console.warn("offers:", err.code));
