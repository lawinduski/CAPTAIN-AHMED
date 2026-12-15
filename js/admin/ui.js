// Small helpers shared by the dashboard pages.
import { esc } from "../core.js";
export { esc };

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const ic = (n, c = "") => `<svg class="ic ${c}" aria-hidden="true"><use href="assets/icons.svg#i-${n}"/></svg>`;
export const val = (id) => document.getElementById(id).value.trim();

let toastTimer;
export function toast(msg, kind = "ok") {
  const el = $("#toast");
  el.textContent = msg;
  el.className = "toast show" + (kind === "bad" ? " bad" : "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = "toast"; }, 3800);
}
export const fail = (err) => { console.warn(err); toast(/permission/.test(err?.code || "") ? "دەسەڵاتا تە نینە بۆ ڤی کاری." : "نەهاتە ئەنجامدان: " + (err?.code || err?.message || ""), "bad"); };

export function confirmBox(text) {
  return new Promise((resolve) => {
    const d = $("#confirmDlg");
    $("#confirmText").textContent = text;
    d.returnValue = "no";
    d.onclose = () => resolve(d.returnValue === "yes");
    d.showModal();
  });
}

// Download a table as a CSV file that opens correctly in Excel (Kurdish/Arabic letters included)
export function csv(filename, headers, rows) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const text = "\ufeff" + [headers, ...rows].map((r) => r.map(q).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

export function waLink(phone, text = "") {
  let p = String(phone || "").replace(/\D/g, "");
  if (p.startsWith("00")) p = p.slice(2); else if (p.startsWith("0")) p = "964" + p.slice(1);
  return `https://wa.me/${p}${text ? "?text=" + encodeURIComponent(text) : ""}`;
}

export function beep() {
  try {
    const c = new (window.AudioContext || window.webkitAudioContext)();
    const o = c.createOscillator(), g = c.createGain();
    o.connect(g); g.connect(c.destination);
    o.frequency.value = 880; g.gain.value = 0.07;
    o.start(); o.stop(c.currentTime + 0.18);
  } catch { /* sound is optional */ }
}

export const siteUrl = () => new URL("./", location.href).href;
export const empty = (text = "چ تۆمار نینن.") => `<p class="text-xs text-slate-500 text-center py-8">${esc(text)}</p>`;
export const searchBox = (id, ph = "گەڕان...") => `<div class="relative flex-1 min-w-[10rem]"><input id="${id}" type="search" placeholder="${ph}" class="a-input ps-9"><span class="absolute top-1/2 -translate-y-1/2 start-3 text-slate-500">${ic("search", "ic-sm")}</span></div>`;
