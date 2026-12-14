// Menu, booking forms, admin tabs and QR code (plain script, no database code here)
// ===== SETTINGS (change them here) =====
window.CA_CONFIG = {
  whatsapp: "9647505559095", // WhatsApp number that receives registrations (country code, no +)
  adminKey: "ea4c7ac40e"          // secret word for the hidden admin link: https://YOUR-SITE/?key=ea4c7ac40e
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

function openBookingWithService(portal, serviceType) {
  switchBookingPortal(portal);
  if (portal === "travel") {
    document.getElementById("trvServiceType").value = serviceType;
    updateTravelDynamicFields();
  }
  document.getElementById("booking-portal-section").scrollIntoView({ behavior: "smooth" });
}

function openBookingWithCard(portal, title) {
  switchBookingPortal(portal);
  if (portal === "travel") {
    document.getElementById("trvServiceType").value = "visa_tour";
    updateTravelDynamicFields();
    document.getElementById("trvDestination").value = title;
  }
  document.getElementById("booking-portal-section").scrollIntoView({ behavior: "smooth" });
}

function switchAdminTab(tabId) {
  document.querySelectorAll(".admin-tab-content").forEach(el => el.classList.add("hidden"));
  document.getElementById(tabId).classList.remove("hidden");
  document.querySelectorAll(".admin-tab-btn").forEach(btn => {
    btn.classList.remove("gold-bg", "text-slate-950");
    btn.classList.add("bg-slate-800");
  });
  const activeBtn = document.getElementById("btn-" + tabId);
  if (activeBtn) {
    activeBtn.classList.remove("bg-slate-800");
    activeBtn.classList.add("gold-bg", "text-slate-950");
  }
}

// HIGH-RESOLUTION QR CODE GENERATOR
function openQrModal() {
  const modal = document.getElementById("qrModal");
  const box = document.getElementById("qrcodeCanvasBox");
  box.innerHTML = "";
  new QRCode(box, {
    text: window.location.origin,
    width: 512,
    height: 512,
    colorDark: "#0b1120",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H
  });
  setTimeout(() => {
    const img = box.querySelector("img");
    const canvas = box.querySelector("canvas");
    if (img) img.style.width = "220px";
    if (canvas) canvas.style.width = "220px";
  }, 50);
  modal.classList.remove("hidden");
}

function downloadHighResQR() {
  const canvas = document.querySelector("#qrcodeCanvasBox canvas");
  if (!canvas) return;
  const link = document.createElement("a");
  link.download = "Captain_Ahmed_Website_QR_HD.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
}
