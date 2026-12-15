// Public page behaviour: menu, pages (views), booking-form helpers and the hidden admin entrance.
// ===== SETTINGS (change them here) =====
window.CA_CONFIG = {
  whatsapp: "9647505559095",              // default WhatsApp number (the owner can change it later in the admin "Settings" page)
  adminKey: "ea4c7ac40e",                 // secret word: https://YOUR-SITE/?key=ea4c7ac40e opens the admin page
  adminPage: "admin-ea4c7ac40e.html"      // name of the admin page file (rename the file and this line together)
};

// ===== MENU (icon button) =====
function setMenu(open) {
  document.getElementById("siteMenu").classList.toggle("hidden", !open);
  document.getElementById("menuIconOpen").classList.toggle("hidden", open);
  document.getElementById("menuIconClose").classList.toggle("hidden", !open);
  document.getElementById("menuBtn").setAttribute("aria-expanded", String(open));
}
function toggleMenu() { setMenu(document.getElementById("siteMenu").classList.contains("hidden")); }
function closeMenu() { setMenu(false); }
document.addEventListener("click", (e) => { if (!e.target.closest("header")) closeMenu(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });

// ===== BOOKING FORM HELPERS =====
function switchBookingPortal(portal) {
  const trvBox = document.getElementById("travelBookingFormBox");
  const instBox = document.getElementById("instituteBookingFormBox");
  const trvBtn = document.getElementById("portalBtnTravel");
  const instBtn = document.getElementById("portalBtnInstitute");

  if (portal === "travel") {
    trvBox.classList.remove("hidden");
    instBox.classList.add("hidden");
    trvBtn.className = "py-3 rounded-xl gold-bg text-slate-950 font-extrabold text-xs sm:text-sm transition";
    instBtn.className = "py-3 rounded-xl text-slate-300 hover:text-white font-extrabold text-xs sm:text-sm transition";
  } else {
    instBox.classList.remove("hidden");
    trvBox.classList.add("hidden");
    instBtn.className = "py-3 rounded-xl bg-sky-600 text-white font-extrabold text-xs sm:text-sm transition";
    trvBtn.className = "py-3 rounded-xl text-slate-300 hover:text-white font-extrabold text-xs sm:text-sm transition";
  }
}

function updateTravelDynamicFields() {
  const val = document.getElementById("trvServiceType").value;
  const ausFields = document.getElementById("ausbildungExtraFields");
  const visaFields = document.getElementById("visaExtraFields");
  if (val === "ausbildung" || val === "work_permit") {
    ausFields.classList.remove("hidden");
    ausFields.classList.add("grid");
    visaFields.classList.add("hidden");
    visaFields.classList.remove("grid");
  } else {
    visaFields.classList.remove("hidden");
    visaFields.classList.add("grid");
    ausFields.classList.add("hidden");
    ausFields.classList.remove("grid");
  }
}

// "Book" buttons on the service cards: choose the service, then open the booking page
function openBookingWithService(portal, serviceType) {
  switchBookingPortal(portal);
  if (portal === "travel") {
    document.getElementById("trvServiceType").value = serviceType;
    updateTravelDynamicFields();
  }
  openBookingPage();
}
function openBookingWithCard(portal, title) {
  switchBookingPortal(portal);
  if (portal === "travel") {
    document.getElementById("trvServiceType").value = "visa_tour";
    updateTravelDynamicFields();
    document.getElementById("trvDestination").value = title;
  }
  openBookingPage();
}
function openBookingPage() {
  if (location.hash === "#/booking") window.scrollTo(0, 0); else location.hash = "#/booking";
}
document.addEventListener("click", (e) => {
  const link = e.target.closest("[data-portal-link]");
  if (link) switchBookingPortal(link.dataset.portalLink);
});

// ===== PAGES: every menu item opens its own page (#/travel, #/visa ...) =====
const VIEWS = ["home", "travel", "visa", "germany", "institute", "booking", "track", "exam", "contact", "about"];
function showView() {
  let name = (location.hash.replace(/^#\/?/, "") || "home").split("/")[0];
  const register = name === "register";
  if (register) { switchBookingPortal("institute"); name = "booking"; }
  if (!VIEWS.includes(name)) name = "home";
  document.querySelectorAll("[data-view]").forEach((el) => el.classList.toggle("hidden", el.dataset.view !== name));
  document.querySelectorAll("[data-nav]").forEach((a) => a.classList.toggle("active", a.dataset.nav === (register ? "register" : name)));
  closeMenu();
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", showView);
showView();

// ===== HIDDEN ADMIN ENTRANCE: 5 quick taps on the logo, or the secret link =====
let logoTaps = 0, logoTimer;
function handleSecretLogoTap() {
  logoTaps++;
  clearTimeout(logoTimer);
  logoTimer = setTimeout(() => { logoTaps = 0; }, 2000);
  if (logoTaps >= 5) location.href = CA_CONFIG.adminPage;
}
if (new URLSearchParams(location.search).get("key") === CA_CONFIG.adminKey) location.replace(CA_CONFIG.adminPage);

// ===== SIDE-SCROLLING ROWS: arrow buttons (desktop); phones just swipe =====
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-hs]");
  if (!b) return;
  const row = b.parentElement.querySelector("[data-hscroll]");
  const rtl = document.documentElement.dir === "rtl";
  row.scrollBy({ left: Number(b.dataset.hs) * (rtl ? -1 : 1) * Math.max(row.clientWidth * 0.8, 260), behavior: "smooth" });
});
