import { initLang, setLang, t, lang, useExtra } from '../../js/language.js';
import { auth, onAuthStateChanged, signInWithEmailAndPassword, signOut, setPersistence, browserSessionPersistence } from './api.js';
import { $, $$ } from './ui.js';

useExtra('admin');

const VIEWS = {
  overview: () => import('./views/overview.js'), bookings: () => import('./views/bookings.js'),
  messages: () => import('./views/messages.js'), offers: () => import('./views/offers.js'),
  visas: () => import('./views/visas.js'), staff: () => import('./views/staff.js'), audit: () => import('./views/audit.js')
};
// [id, requirement]: null = everyone signed in, 'owner' = owner only, otherwise a permission name
const TABS = [['overview', null], ['bookings', 'bookings'], ['messages', 'messages'], ['offers', 'offers'], ['visas', 'visas'], ['staff', 'owner'], ['audit', 'owner']];

let ctx = null, current = 'overview', cleanup = null, loginShown = false, idleTimer;
const show = (id) => ['gate', 'login', 'app'].forEach((x) => { $('#' + x).hidden = x !== id; });
const loginError = (key) => { const e = $('#loginErr'); e.textContent = t(key); e.hidden = false; };

/* ---- hidden entry: 5 quick clicks on the (c) mark reveal the sign-in form ---- */
let knocks = [];
$('#knock').addEventListener('click', () => {
  const now = Date.now();
  knocks = knocks.filter((x) => now - x < 3000);
  knocks.push(now);
  if (knocks.length >= 5) {
    knocks = []; loginShown = true; document.title = 'Admin'; show('login'); $('#loginForm').elements.email.focus();
  }
});

/* ---- sign-in with a client-side lockout (extra to Firebase's own throttling) ---- */
const LOCK = 'ca_adm_fail';
const fails = () => { try { return JSON.parse(localStorage.getItem(LOCK) || '[0,0]'); } catch { return [0, 0]; } };
function lockLeft() {
  const [n, ts] = fails();
  const left = n >= 5 ? ts + 5 * 60000 - Date.now() : 0;
  if (n >= 5 && left <= 0) { try { localStorage.removeItem(LOCK); } catch { /* ignore */ } }
  return Math.max(0, left);
}
function bump(ok) {
  try { ok ? localStorage.removeItem(LOCK) : localStorage.setItem(LOCK, JSON.stringify([fails()[0] + 1, Date.now()])); } catch { /* ignore */ }
}

$('#loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target, btn = f.querySelector('button');
  $('#loginErr').hidden = true;
  if (lockLeft()) return loginError('a.locked');
  btn.disabled = true;
  try {
    await signInWithEmailAndPassword(auth, f.elements.email.value.trim().toLowerCase(), f.elements.password.value);
    f.elements.password.value = '';
  } catch { bump(false); loginError('a.login_err'); }
  finally { btn.disabled = false; }
});

$('#logout').addEventListener('click', () => { loginShown = false; signOut(auth); });

/* ---- session: ends with the tab, and after 30 idle minutes ---- */
const arm = () => { clearTimeout(idleTimer); if (ctx) idleTimer = setTimeout(() => { loginShown = false; signOut(auth); }, 30 * 60000); };
['click', 'keydown', 'pointerdown'].forEach((ev) => document.addEventListener(ev, arm, { passive: true }));

/* ---- tabs ---- */
function renderTabs() {
  const ok = (req) => req === null || (req === 'owner' ? ctx.isOwner : ctx.can(req));
  $('#tabs').innerHTML = TABS.filter(([, req]) => ok(req))
    .map(([id]) => `<button type="button" data-tab="${id}" class="${id === current ? 'on' : ''}">${t('a.tab.' + id)}</button>`).join('');
  $('#roleLabel').textContent = t('a.role.' + ctx.role);
  $('#whoami').textContent = ctx.user.email;
}
$('#tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) open(b.dataset.tab); });

async function open(id) {
  current = id;
  if (cleanup) { try { cleanup(); } catch { /* ignore */ } cleanup = null; }
  $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === id));
  const v = $('#view');
  v.replaceChildren();
  v.onclick = v.onchange = v.onsubmit = v.oninput = null;
  cleanup = (await VIEWS[id]()).default.mount(v, ctx);
}

/* ---- auth gate: only owner/admin claims get in; anyone else is signed straight out ---- */
$$('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
document.addEventListener('langchange', () => {
  $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang())));
  if (ctx) { renderTabs(); open(current); }
});

try { await setPersistence(auth, browserSessionPersistence); await initLang(); }
finally { document.documentElement.classList.add('ready'); }

onAuthStateChanged(auth, async (user) => {
  if (!user) { ctx = null; if (cleanup) { cleanup(); cleanup = null; } show(loginShown ? 'login' : 'gate'); return; }
  const tok = await user.getIdTokenResult(true).catch(() => null);
  const c = tok?.claims || {};
  if (!['owner', 'admin'].includes(c.role)) {
    bump(false); loginShown = true; loginError('a.login_err'); await signOut(auth); return;
  }
  const perms = c.perms || [];
  ctx = { user, role: c.role, isOwner: c.role === 'owner', can: (p) => c.role === 'owner' || perms.includes(p) };
  current = 'overview'; renderTabs(); show('app'); open('overview'); arm();
});
