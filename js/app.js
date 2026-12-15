// PUBLIC SITE: offers, booking (database + WhatsApp), messages, visa tracking.
import { db, state, $, esc, nowStr, safeUrl } from "./core.js";
import { collection, addDoc, doc, getDoc, getDocs, query, orderBy, limit, onSnapshot }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { t, lang, initLang } from "./i18n.js";

// Contact details come from the database (admin "Settings" page); these are the fallbacks.
const DEFAULTS = { whatsapp: CA_CONFIG.whatsapp, phone1: "07505559095", phone2: "07505559094", phone3: "07505559093" };
let settings = { ...DEFAULTS };
const waNumber = () => String(settings.whatsapp || CA_CONFIG.whatsapp).replace(/\D/g, "");
const safeLink = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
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
  const url = `https://wa.me/${waNumber()}?text=${encodeURIComponent(text)}`;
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
      deviceId, submittedAt: nowStr(), createdAt: Date.now(), status: "new"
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
      </div>
    </div>`;
}

let homeFilter = "all"; // "all" | "travel" | "institute"
const slide = (id, item) => `<div class="hitem">${offerCard(id, item)}</div>`;
function renderHome(all = Object.entries(state.offers).sort((x, y) => (y[1].createdAt || 0) - (x[1].createdAt || 0))) {
  const type = (o) => (o.category === "travel" ? "travel" : "institute");
  const featured = all.filter(([, o]) => homeFilter === "all" || type(o) === homeFilter).slice(0, 10);
  $("featuredGrid").innerHTML = featured.length ? featured.map(([id, o]) => slide(id, o)).join("")
    : `<p class="text-xs text-slate-400 py-6 px-2">${esc(t("js.no_offers"))}</p>`;
  const discounted = all.filter(([, o]) => o.discountPrice && String(o.discountPrice).trim()).slice(0, 10);
  $("discountGrid").innerHTML = discounted.map(([id, o]) => slide(id, o)).join("");
  $("discountBox").classList.toggle("hidden", !discounted.length);
  $("featuredBox").classList.toggle("hidden", all.length === 0);
}

function renderOffers() {
  const grids = { travel: $("travelGrid"), institute: $("instituteGrid") };
  const html = { travel: "", institute: "" };
  const all = Object.entries(state.offers).sort((x, y) => (y[1].createdAt || 0) - (x[1].createdAt || 0));
  all.forEach(([id, item]) => { html[item.category === "travel" ? "travel" : "institute"] += offerCard(id, item); });
  for (const k of ["travel", "institute"]) {
    grids[k].innerHTML = html[k] || `<p class="text-xs text-slate-400 col-span-full text-center py-6">${esc(t("js.no_offers"))}</p>`;
  }
  renderHome(all);
}

document.addEventListener("click", (e) => {
  const chip = e.target.closest("[data-chip]");
  if (chip) {
    homeFilter = chip.dataset.chip;
    document.querySelectorAll("[data-chip]").forEach((c) => c.classList.toggle("active", c === chip));
    return renderHome();
  }
  const book = e.target.closest("[data-book]");
  if (book) openBookingWithCard(book.dataset.book, book.dataset.title);
});

document.addEventListener("langchange", renderOffers);

/* ---------------- contact details, testimonials, gallery ---------------- */
const icon = (n, c = "") => `<svg class="ic ${c}" aria-hidden="true"><use href="assets/icons.svg#i-${n}"/></svg>`;

function renderContact() {
  const L = lang();
  const phones = [settings.phone1, settings.phone2, settings.phone3].filter(Boolean);
  const address = settings[`address_${L}`] || settings.address_ku || t("footer.1");
  const hours = settings[`hours_${L}`] || settings.hours_ku || "";
  const map = safeLink(settings.mapsUrl);
  const socials = [["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"], ["telegram", "Telegram"]].filter(([k]) => safeLink(settings[k]));
  const box = (ic, label, body) => `<div class="glass rounded-2xl border border-slate-800 p-4 flex gap-3 items-start"><span class="tile-ic sm">${icon(ic)}</span><div class="min-w-0 space-y-1"><div class="text-[11px] font-bold text-slate-400">${esc(label)}</div>${body}</div></div>`;
  const btn = "px-4 py-2.5 rounded-xl font-extrabold text-xs inline-flex items-center gap-2";
  const html = `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      ${box("phone", t("n.c.call"), phones.map((p) => `<a href="tel:${esc(p)}" dir="ltr" class="block text-white font-extrabold text-sm">${esc(p)}</a>`).join(""))}
      ${box("pin", t("n.c.address"), `<p class="text-sm text-white font-bold leading-relaxed">${esc(address)}</p>`)}
      ${hours ? box("clock", t("n.c.hours"), `<p class="text-sm text-white font-bold leading-relaxed">${esc(hours)}</p>`) : ""}
      ${socials.length ? box("link", t("n.c.social"), `<div class="flex flex-wrap gap-2">${socials.map(([k, n]) => `<a href="${esc(safeLink(settings[k]))}" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-amber-400 text-xs font-bold">${n}</a>`).join("")}</div>`) : ""}
    </div>
    <div class="flex flex-wrap gap-3 pt-4">
      <a href="https://wa.me/${esc(waNumber())}" target="_blank" rel="noopener" class="${btn} bg-emerald-600 hover:bg-emerald-500 text-white">${icon("message")}${esc(t("n.c.wa"))}</a>
      ${phones[0] ? `<a href="tel:${esc(phones[0])}" class="${btn} gold-bg text-slate-950">${icon("phone")}${esc(t("n.c.call"))}</a>` : ""}
      ${map ? `<a href="${esc(map)}" target="_blank" rel="noopener" class="${btn} bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white">${icon("pin")}${esc(t("n.c.map"))}</a>` : ""}
    </div>`;
  document.querySelectorAll("[data-contact]").forEach((el) => { el.innerHTML = html; });
  document.querySelectorAll('[data-fill="phones"]').forEach((el) => { el.textContent = phones.join(" | "); });
  document.querySelectorAll('[data-fill="address"]').forEach((el) => { el.textContent = address; });
  if (phones[0]) $("fabCall").href = "tel:" + phones[0];
  $("fabWa").href = "https://wa.me/" + waNumber();
}

let testimonials = [], gallery = [];
function renderContent() {
  document.querySelectorAll("[data-testimonials]").forEach((el) => {
    el.innerHTML = testimonials.map((x) => `<figure class="glass rounded-2xl border border-slate-800 p-5 space-y-3"><blockquote class="text-sm text-slate-200 leading-relaxed">${esc(x.text)}</blockquote><figcaption class="text-xs font-extrabold text-amber-400">${esc(x.name)}</figcaption></figure>`).join("");
  });
  document.querySelectorAll("[data-testimonials-box]").forEach((el) => el.classList.toggle("hidden", !testimonials.length));
  document.querySelectorAll("[data-gallery]").forEach((el) => {
    el.innerHTML = gallery.map((x) => `<img src="${esc(safeUrl(x.image))}" alt="${esc(x.caption || "")}" loading="lazy" class="w-full h-36 sm:h-44 object-cover rounded-2xl border border-slate-800">`).join("");
  });
  document.querySelectorAll("[data-gallery-box]").forEach((el) => el.classList.toggle("hidden", !gallery.length));
}
const loadList = (name, n) => getDocs(query(collection(db, name), orderBy("createdAt", "desc"), limit(n))).then((s) => s.docs.map((d) => d.data())).catch(() => []);

document.addEventListener("langchange", renderContact);

await initLang();
renderContact();
onSnapshot(doc(db, "settings", "site"), (s) => {
  settings = { ...DEFAULTS, ...(s.exists() ? s.data() : {}) };
  CA_CONFIG.whatsapp = waNumber(); // the exam page uses it too
  renderContact();
}, (err) => console.warn("settings:", err.code));
Promise.all([loadList("testimonials", 6), loadList("gallery", 12)]).then(([tt, gg]) => { testimonials = tt; gallery = gg; renderContent(); });
onSnapshot(query(collection(db, "offers"), orderBy("createdAt", "desc")), (snapshot) => {
  state.offers = {};
  snapshot.forEach((d) => { state.offers[d.id] = d.data(); });
  renderOffers();
}, (err) => console.warn("offers:", err.code));
