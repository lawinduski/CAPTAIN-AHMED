// Three languages: Badini Kurdish (default), Arabic, English. Switching needs no page reload.
const DIR = { ku: "rtl", ar: "rtl", en: "ltr" };
let dict = {};
let current = "ku";

export const lang = () => current;
export const t = (key, vars = {}) =>
  String(dict[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

export function apply() {
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  document.querySelectorAll("[data-lang]").forEach((b) => b.classList.toggle("active", b.dataset.lang === current));
  document.title = t("meta.title");
}

export async function setLang(code) {
  if (!DIR[code]) code = "ku";
  dict = (await import(`../translations/${code}.js`)).default;
  current = code;
  try { localStorage.setItem("ca_lang", code); } catch { /* private mode */ }
  document.documentElement.lang = code;
  document.documentElement.dir = DIR[code];
  apply();
  document.dispatchEvent(new CustomEvent("langchange", { detail: code }));
}

export function initLang() {
  let saved = "ku";
  try { saved = localStorage.getItem("ca_lang") || "ku"; } catch { /* ignore */ }
  return setLang(saved);
}

window.setLang = setLang; // used by the language buttons in the menu
window.caT = t;           // lets plain scripts (exam.js) use translations
