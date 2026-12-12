import { watch, patch, remove, logAction } from '../api.js';
import { esc, when, toast, fail, waLink } from '../ui.js';
import { t } from '../../../js/language.js';

export default {
  mount(el, ctx) {
    const card = (r) => `<article class="card"><div class="card-body">
        <h3>${esc(r.name)}</h3><p>${esc(r.content)}</p>
        <small>${esc(when(r.createdAt))} | <span dir="ltr">${esc(r.phone)}</span></small></div>
      <footer class="stack"><div class="row">
        ${r.phone ? `<a class="btn btn-ghost" target="_blank" rel="noopener" href="${esc(waLink(r.phone))}">WhatsApp</a>` : ''}
        <select data-st="${esc(r.id)}">${['new', 'read'].map((s) => `<option value="${s}" ${s === r.status ? 'selected' : ''}>${esc(t('a.ms.' + s))}</option>`).join('')}</select>
        ${ctx.isOwner ? `<button type="button" class="btn btn-ghost bad" data-del="${esc(r.id)}">${t('a.delete')}</button>` : ''}
      </div></footer></article>`;

    el.innerHTML = '<div id="ml" class="grid"></div>';
    el.onchange = async (e) => {
      const id = e.target.dataset.st;
      if (!id) return;
      try { await patch('messages', id, { status: e.target.value }); toast(t('a.saved')); } catch (err) { fail(err); }
    };
    el.onclick = async (e) => {
      const id = e.target.closest('[data-del]')?.dataset.del;
      if (!id || !confirm(t('a.confirm'))) return;
      try { await remove('messages', id); logAction('message.delete', id); toast(t('a.deleted')); } catch (err) { fail(err); }
    };
    return watch('messages', (rows, err) => {
      if (err) return fail(err);
      el.querySelector('#ml').innerHTML = rows.length ? rows.map(card).join('') : `<p class="empty">${t('a.empty')}</p>`;
    });
  }
};
