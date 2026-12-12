// Three languages only: Badini Kurdish (default), Arabic, English. No page reload on switch.
const LANGS = { ku: 'rtl', ar: 'rtl', en: 'ltr' };
let extra = [];
export const useExtra = (...names) => { extra = names; }; // e.g. 'admin' loads translations/<lang>.admin.js
let dict = {};
let current = 'ku';

export const t = (key) => dict[key] ?? key;
export const lang = () => current;

export function apply() {
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.title = t('meta.title');
}

export async function setLang(code) {
  if (!LANGS[code]) code = 'ku';
  const mods = await Promise.all([import(`../translations/${code}.js`), ...extra.map((n) => import(`../translations/${code}.${n}.js`))]);
  dict = Object.assign({}, ...mods.map((m) => m.default));
  current = code;
  try { localStorage.setItem('ca_lang', code); } catch { /* private mode */ }
  document.documentElement.lang = code;
  document.documentElement.dir = LANGS[code];
  apply();
  document.dispatchEvent(new CustomEvent('langchange', { detail: code }));
}

export function initLang() {
  let saved = 'ku';
  try { saved = localStorage.getItem('ca_lang') || 'ku'; } catch { /* ignore */ }
  return setLang(saved);
}
