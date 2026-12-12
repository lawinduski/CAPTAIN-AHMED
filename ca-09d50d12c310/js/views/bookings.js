import { watch, patch, remove, logAction } from '../api.js';
import { esc, when, toast, fail, waLink } from '../ui.js';
import { t } from '../../../js/language.js';

const ST = ['new', 'contacted', 'accepted', 'rejected', 'completed'];

export default {
  mount(el, ctx) {
    let rows = [], portal = 'all';
    const card = (r) => `<article class="card"><div class="card-body">
        <h3>${esc(r.name)}</h3><p><b>${esc(r.serviceLabel)}</b><br>${esc(r.details)}</p>
        <small>${esc(when(r.createdAt))} | ${esc(r.portal)}</small></div>
      <footer class="stack">
        <div class="row"><a class="btn btn-ghost" dir="ltr" href="tel:${esc(r.phone)}">${esc(r.phone)}</a>
          <a class="btn btn-ghost" target="_blank" rel="noopener" href="${esc(waLink(r.phone))}">WhatsApp</a></div>
        <div class="row"><select data-st="${esc(r.id)}">${ST.map((s) => `<option value="${s}" ${s === r.status ? 'selected' : ''}>${esc(t('a.bs.' + s))}</option>`).join('')}</select>
          ${ctx.isOwner ? `<button type="button" class="btn btn-ghost bad" data-del="${esc(r.id)}">${t('a.delete')}</button>` : ''}</div>
      </footer></article>`;

    el.innerHTML = `<div class="toolbar"><select data-f>
        <option value="all">${t('a.all')}</option><option value="travel">${t('bk.travel')}</option><option value="institute">${t('nav.register')}</option></select></div>
      <div id="bl" class="grid"></div>`;
    const draw = () => {
      const list = rows.filter((r) => portal === 'all' || r.portal === portal);
      el.querySelector('#bl').innerHTML = list.length ? list.map(card).join('') : `<p class="empty">${t('a.empty')}</p>`;
    };

    el.onchange = async (e) => {
      if (e.target.matches('[data-f]')) { portal = e.target.value; return draw(); }
      const id = e.target.dataset.st;
      if (!id) return;
      try { await patch('bookings', id, { status: e.target.value }); logAction('booking.status:' + e.target.value, id); toast(t('a.saved')); }
      catch (err) { fail(err); }
    };
    el.onclick = async (e) => {
      const id = e.target.closest('[data-del]')?.dataset.del;
      if (!id || !confirm(t('a.confirm'))) return;
      try { await remove('bookings', id); logAction('booking.delete', id); toast(t('a.deleted')); } catch (err) { fail(err); }
    };
    return watch('bookings', (r, err) => { if (err) return fail(err); rows = r; draw(); });
  }
};
