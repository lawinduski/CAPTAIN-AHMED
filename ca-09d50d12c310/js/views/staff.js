import { call } from '../api.js';
import { esc, toast, fail } from '../ui.js';
import { t } from '../../../js/language.js';

const PERMS = ['offers', 'bookings', 'visas', 'messages'];
const boxes = (sel = []) => PERMS.map((p) => `<label class="chk"><input type="checkbox" value="${p}" ${sel.includes(p) ? 'checked' : ''}> ${t('a.tab.' + p)}</label>`).join('');

export default {
  mount(el) {
    el.innerHTML = `<form id="sf" class="form panel"><h3>${t('a.add_staff')}</h3>
        <input name="email" type="email" dir="ltr" required autocomplete="off" placeholder="${t('a.email')}">
        <input name="password" type="password" dir="ltr" required minlength="10" autocomplete="new-password" placeholder="${t('a.pwd_hint')}">
        <div class="row" id="np">${boxes()}</div>
        <button class="btn btn-gold" type="submit">${t('a.save')}</button></form><div id="sl" class="rows"></div>`;
    let alive = true;

    const load = async () => {
      try {
        const list = await call('listStaff');
        if (!alive) return;
        el.querySelector('#sl').innerHTML = list.map((u) => `<div class="row-item" data-uid="${esc(u.uid)}" data-disabled="${u.disabled}">
          <div class="grow"><b dir="ltr">${esc(u.email)}</b> <span class="badge">${esc(t('a.role.' + u.role))}</span> ${u.disabled ? `<span class="badge bad">${t('a.disabled')}</span>` : ''}</div>
          ${u.role === 'admin' ? `<div class="row perms">${boxes(u.perms)}</div>
            <button type="button" class="btn btn-ghost" data-save>${t('a.save')}</button>
            <button type="button" class="btn btn-ghost ${u.disabled ? '' : 'bad'}" data-toggle>${t(u.disabled ? 'a.enable' : 'a.disable')}</button>` : ''}</div>`).join('');
      } catch (err) { fail(err); }
    };

    el.onclick = async (e) => {
      const b = e.target.closest('[data-save],[data-toggle]');
      if (!b) return;
      const row = b.closest('[data-uid]');
      const data = { uid: row.dataset.uid };
      if (b.matches('[data-save]')) data.perms = [...row.querySelectorAll('.perms input:checked')].map((c) => c.value);
      else { if (!confirm(t('a.confirm'))) return; data.disabled = row.dataset.disabled !== 'true'; }
      try { await call('updateStaff', data); toast(t('a.saved')); load(); } catch (err) { fail(err); }
    };

    el.onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target, btn = f.querySelector('[type=submit]');
      btn.disabled = true;
      try {
        await call('createStaff', {
          email: f.elements.email.value, password: f.elements.password.value,
          perms: [...f.querySelectorAll('#np input:checked')].map((c) => c.value)
        });
        f.reset(); toast(t('a.saved')); load();
      } catch (err) { fail(err); }
      finally { btn.disabled = false; }
    };
    load();
    return () => { alive = false; };
  }
};
