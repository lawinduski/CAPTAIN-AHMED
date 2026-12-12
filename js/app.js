import { initLang, setLang, t, lang } from './language.js';
import { watchOffers, createBooking, createMessage } from '../services/database.js';
import { trackVisa } from '../services/visa.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeImg = (u) => (/^(https:\/\/|data:image\/)/.test(u || '') ? u : '');

const SERVICES = [
  { id: 'ausbildung', grid: 'germany' }, { id: 'work_permit', grid: 'germany' },
  { id: 'family_reunion', grid: 'germany' }, { id: 'visa_tour', grid: 'visa' }
];
const STATUS_ALIAS = { submitted: 'received', embassy: 'sent' }; // statuses used by the old site
const PHONE_RE = /^\+?[\d\s-]{7,18}$/;

let offers = [];
let offersState = 'loading';
let portal = 'travel';

/* ---------- feedback ---------- */
let toastTimer;
function toast(msg, bad = false) {
  const el = $('#toast');
  el.textContent = msg;
  el.className = 'toast show' + (bad ? ' bad' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = 'toast'; }, 4000);
}
const fail = (key) => { throw Object.assign(new Error(key), { userMsg: t(key) }); };

/* ---------- menu + language ---------- */
const menu = $('#menu');
const menuBtn = $('#menuBtn');
function setMenu(open) {
  menu.hidden = !open;
  menuBtn.setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('no-scroll', open);
}
menuBtn.addEventListener('click', () => setMenu(menu.hidden));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
$$('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));

/* ---------- rendering ---------- */
function renderServices() {
  for (const g of ['germany', 'visa']) {
    $(`#${g}Grid`).innerHTML = SERVICES.filter((s) => s.grid === g).map((s) => `
      <article class="card svc">
        <div class="card-body"><h3>${esc(t(`svc.${s.id}.title`))}</h3><p>${esc(t(`svc.${s.id}.desc`))}</p></div>
        <footer><button type="button" class="btn btn-gold" data-book="travel" data-service="${s.id}">${esc(t('btn.book'))}</button></footer>
      </article>`).join('');
  }
}

const field = (o, k) => o[`${k}_${lang()}`] || o[k] || ''; // optional title_ar / desc_en ... fall back to the stored text

function offerCard(o) {
  const img = safeImg(o.image);
  const disc = o.discountPrice && String(o.discountPrice).trim();
  return `<article class="card">
    <div>${img ? `<img src="${esc(img)}" alt="" loading="lazy" decoding="async">` : ''}
      <div class="card-body"><h3>${esc(field(o, 'title'))}</h3><p>${esc(field(o, 'desc'))}</p></div></div>
    <footer>
      <div class="price">${disc ? `<s>${esc(o.price)}</s><b>${esc(disc)}</b>` : `<b>${esc(o.price)}</b>`}<small>${esc(o.duration)}</small></div>
      <button type="button" class="btn btn-gold" data-book="${o.category === 'travel' ? 'travel' : 'institute'}" data-service="offer:${esc(o.id)}">${esc(t('btn.book'))}</button>
    </footer></article>`;
}

function renderOffers() {
  for (const [cat, id] of [['travel', 'travelGrid'], ['institute', 'instituteGrid']]) {
    const items = offers.filter((o) => o.category === cat);
    $(`#${id}`).innerHTML = offersState === 'loading' ? `<p class="empty">${esc(t('state.loading'))}</p>`
      : offersState === 'error' ? `<p class="empty">${esc(t('err.offers'))}</p>`
      : items.length ? items.map(offerCard).join('') : `<p class="empty">${esc(t('empty.offers'))}</p>`;
  }
}

/* ---------- booking ---------- */
const offerOpts = (cat) => offers.filter((o) => o.category === cat).map((o) => ({ v: `offer:${o.id}`, l: field(o, 'title') }));

function fillServices(selected) {
  const sel = $('#bkService');
  const keep = selected || sel.value;
  let opts = portal === 'travel'
    ? [...SERVICES.map((s) => ({ v: s.id, l: t(`svc.${s.id}.title`) })), ...offerOpts('travel')]
    : offerOpts('institute');
  if (!opts.length) opts = [{ v: 'general', l: t('nav.institute') }];
  sel.innerHTML = opts.map((o) => `<option value="${esc(o.v)}">${esc(o.l)}</option>`).join('');
  if (keep && opts.some((o) => o.v === keep)) sel.value = keep;
}

function setPortal(p, selected) {
  portal = p;
  $$('[data-portal]').forEach((b) => b.classList.toggle('on', b.dataset.portal === p));
  fillServices(selected);
}

document.addEventListener('click', (e) => {
  const book = e.target.closest('[data-book]');
  if (book) { setPortal(book.dataset.book, book.dataset.service); $('#booking').scrollIntoView(); return; }
  const seg = e.target.closest('[data-portal]');
  if (seg) { setPortal(seg.dataset.portal); return; }
  const link = e.target.closest('[data-portal-link]');
  if (link) setPortal(link.dataset.portalLink);
});

/* ---------- forms ---------- */
async function guarded(e, fn) {
  e.preventDefault();
  const form = e.target;
  if (form.elements.website.value) return; // honeypot
  const btn = form.querySelector('[type=submit]');
  btn.disabled = true;
  try { await fn(Object.fromEntries(new FormData(form)), form); }
  catch (err) { toast(err.userMsg || t('err.send'), true); }
  finally { btn.disabled = false; }
}

$('#bookingForm').addEventListener('submit', (e) => guarded(e, async (d, f) => {
  if (d.name.trim().length < 2) fail('err.send');
  if (!PHONE_RE.test(d.phone.trim())) fail('err.phone');
  await createBooking({
    portal, name: d.name.trim(), phone: d.phone.replace(/\s+/g, ''),
    serviceLabel: $('#bkService').selectedOptions[0].textContent.slice(0, 160), details: d.details.trim()
  });
  f.reset(); fillServices(); toast(t('ok.sent'));
}));

$('#contactForm').addEventListener('submit', (e) => guarded(e, async (d, f) => {
  if (d.name.trim().length < 2 || d.content.trim().length < 2) fail('err.send');
  if (d.phone.trim() && !PHONE_RE.test(d.phone.trim())) fail('err.phone');
  await createMessage({ name: d.name.trim(), phone: d.phone.replace(/\s+/g, ''), content: d.content.trim() });
  f.reset(); toast(t('ok.sent'));
}));

/* ---------- visa tracking ---------- */
function showTrack(r, errKey) {
  const out = $('#trackResult');
  out.replaceChildren();
  out.hidden = false;
  out.classList.toggle('bad', !!errKey);
  const line = (cls, txt) => { const p = document.createElement('p'); p.className = cls; p.textContent = txt; out.append(p); };
  if (errKey) return line('status', t(errKey));
  const st = STATUS_ALIAS[r.status] || r.status;
  line('status ' + (['approved', 'completed'].includes(st) ? 'ok' : ['rejected', 'cancelled'].includes(st) ? 'bad' : ''), t(`status.${st}`));
  if (r.visaType) line('meta', `${t('track.type')}: ${r.visaType}`);
  if (r.publicNote) line('note', r.publicNote);
  if (r.updatedAt) line('meta', `${t('track.updated')}: ${new Date(r.updatedAt).toLocaleDateString(lang() === 'en' ? 'en-GB' : 'ar-IQ')}`);
}

$('#trackForm').addEventListener('submit', (e) => guarded(e, async (d) => {
  $('#trackResult').hidden = true;
  if (!d.code.trim() || !PHONE_RE.test(d.phone.trim())) return showTrack(null, 'err.phone');
  try { showTrack(await trackVisa(d.code.trim().toUpperCase(), d.phone.trim())); }
  catch (err) {
    showTrack(null, err.code === 'functions/not-found' ? 'track.notfound' : err.code === 'functions/resource-exhausted' ? 'track.limit' : 'err.generic');
  }
}));

/* ---------- start ---------- */
document.addEventListener('langchange', () => {
  $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang())));
  renderServices(); renderOffers(); fillServices();
});

try { await initLang(); } finally { document.documentElement.classList.add('ready'); }
watchOffers(
  (list) => { offers = list; offersState = 'ok'; renderOffers(); fillServices(); },
  () => { offersState = 'error'; renderOffers(); }
);
