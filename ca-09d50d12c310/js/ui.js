import { t, lang } from '../../js/language.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let timer;
export function toast(msg, bad = false) {
  const el = $('#toast');
  el.textContent = msg;
  el.className = 'toast show' + (bad ? ' bad' : '');
  clearTimeout(timer);
  timer = setTimeout(() => { el.className = 'toast'; }, 4000);
}
export const fail = (err) => toast(t(/permission-denied/.test(err?.code || '') ? 'a.denied' : 'a.err'), true);

export function when(v) {
  const d = v?.toDate ? v.toDate() : v ? new Date(v) : null;
  return d && !isNaN(d) ? d.toLocaleString(lang() === 'en' ? 'en-GB' : 'ar-IQ', { dateStyle: 'short', timeStyle: 'short' }) : '';
}

export function waLink(phone, text = '') {
  let p = String(phone || '').replace(/\D/g, '');
  if (p.startsWith('0')) p = '964' + p.slice(1);
  return `https://wa.me/${p}${text ? '?text=' + encodeURIComponent(text) : ''}`;
}
