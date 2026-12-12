import { watch, call, getHistory } from '../api.js';
import { esc, when, toast, fail, waLink } from '../ui.js';
import { t } from '../../../js/language.js';

const STATUSES = ['received', 'reviewing', 'prepared', 'sent', 'pending', 'approved', 'rejected', 'completed', 'cancelled'];
const st = (s) => ({ submitted: 'received', embassy: 'sent' }[s] || s); // statuses used by the old site

export default {
  mount(el, ctx) {
    let rows = [], q = '';
    const opts = STATUSES.map((s) => `<option value="${s}">${esc(t('status.' + s))}</option>`).join('');
    el.innerHTML = `<form id="vf" class="form panel">
        <label>${t('a.code')}<input name="code" dir="ltr" maxlength="20" placeholder="${t('a.code_auto')}"></label>
        <label>${t('a.vname')}<input name="name" required maxlength="80"></label>
        <label>${t('bk.phone')}<input name="phone" type="tel" dir="ltr" required maxlength="20"></label>
        <label>${t('a.vtype')}<input name="visaType" required maxlength="120"></label>
        <label>${t('a.status')}<select name="status">${opts}</select></label>
        <label>${t('a.public_note')}<input name="publicNote" maxlength="300"></label>
        <label>${t('a.internal_note')}<textarea name="internalNote" rows="2" maxlength="1000"></textarea></label>
        <div class="row"><button class="btn btn-gold" type="submit">${t('a.save')}</button><button type="button" class="btn btn-ghost" id="vr">${t('a.cancel')}</button></div>
        <div id="vd" class="notice" hidden></div></form>
      <div class="panel bulk"><select id="bs">${opts}</select><input id="bn" maxlength="300" placeholder="${t('a.public_note')}"><button type="button" class="btn btn-gold" id="ba">${t('a.apply')}</button></div>
      <input id="vq" type="search" placeholder="${t('a.search')}"><div id="vl" class="rows"></div>`;
    const form = el.querySelector('#vf');

    const reset = () => { form.reset(); form.elements.code.readOnly = false; };
    const draw = () => {
      const list = rows.filter((r) => !q || `${r.code} ${r.name}`.toLowerCase().includes(q));
      el.querySelector('#vl').innerHTML = list.length ? list.map((r) => `<div class="row-item" data-code="${esc(r.code)}">
        <label class="chk"><input type="checkbox" class="bulk-cb" value="${esc(r.code)}"></label>
        <div class="grow"><b dir="ltr">${esc(r.code)}</b> ${esc(r.name)}<br><small>${esc(r.visaType || r.country || '')} | <span dir="ltr">${esc(r.phone || '')}</span></small></div>
        <span class="badge">${esc(t('status.' + st(r.status)))}</span>
        <button type="button" class="btn btn-ghost" data-edit>${t('a.edit')}</button>
        <button type="button" class="btn btn-ghost" data-hist>${t('a.history')}</button>
        ${ctx.isOwner ? `<button type="button" class="btn btn-ghost bad" data-del>${t('a.delete')}</button>` : ''}
        <div class="hist" hidden></div></div>`).join('') : `<p class="empty">${t('a.empty')}</p>`;
    };

    el.oninput = (e) => { if (e.target.id === 'vq') { q = e.target.value.trim().toLowerCase(); draw(); } };

    el.onclick = async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.id === 'vr') return reset();
      if (b.id === 'ba') {
        const codes = [...el.querySelectorAll('.bulk-cb:checked')].map((c) => c.value);
        if (!codes.length) return;
        try { const r = await call('bulkVisaStatus', { codes, status: el.querySelector('#bs').value, publicNote: el.querySelector('#bn').value }); toast(`${t('a.saved')} (${r.updated})`); }
        catch (err) { fail(err); }
        return;
      }
      const item = b.closest('[data-code]');
      if (!item) return;
      const code = item.dataset.code;
      if (b.matches('[data-edit]')) {
        const r = rows.find((x) => x.code === code);
        form.elements.code.value = code; form.elements.code.readOnly = true;
        ['name', 'phone', 'internalNote', 'publicNote'].forEach((k) => { form.elements[k].value = r[k] || ''; });
        form.elements.visaType.value = r.visaType || r.country || '';
        form.elements.status.value = STATUSES.includes(st(r.status)) ? st(r.status) : 'received';
        form.scrollIntoView();
      } else if (b.matches('[data-hist]')) {
        const box = item.querySelector('.hist');
        box.hidden = !box.hidden;
        if (box.hidden) return;
        try {
          const h = await getHistory(code);
          box.innerHTML = h.length ? h.map((x) => `<div>${esc(when(x.at))} | ${esc(t('status.' + st(x.status)))} | ${esc(x.by)}${x.publicNote ? ' | ' + esc(x.publicNote) : ''}</div>`).join('') : esc(t('a.empty'));
        } catch (err) { fail(err); }
      } else if (b.matches('[data-del]') && confirm(t('a.confirm'))) {
        try { await call('deleteVisa', { code }); toast(t('a.deleted')); } catch (err) { fail(err); }
      }
    };

    el.onsubmit = async (e) => {
      e.preventDefault();
      const btn = form.querySelector('[type=submit]');
      btn.disabled = true;
      try {
        const r = await call('saveVisa', Object.fromEntries(new FormData(form)));
        const note = el.querySelector('#vd');
        const phone = form.elements.phone.value;
        note.innerHTML = `${esc(t('a.code_made'))} <b dir="ltr">${esc(r.code)}</b> <a class="btn btn-ghost" target="_blank" rel="noopener" href="${esc(waLink(phone, t('a.wa_msg').replace('{code}', r.code)))}">${esc(t('a.send_wa'))}</a>`;
        note.hidden = false; reset(); toast(t('a.saved'));
      } catch (err) { fail(err); }
      finally { btn.disabled = false; }
    };
    // Legacy visa docs have `code` but not newer fields, so order by code for a stable list.
    return watch('visas', (r, err) => { if (err) return fail(err); rows = r; draw(); }, { order: 'code', dir: 'asc', max: 500 });
  }
};
