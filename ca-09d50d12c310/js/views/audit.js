import { watch } from '../api.js';
import { esc, when, fail } from '../ui.js';
import { t } from '../../../js/language.js';

export default {
  mount(el) {
    el.innerHTML = '<div id="al" class="rows"></div>';
    return watch('audit_logs', (rows, err) => {
      if (err) return fail(err);
      el.querySelector('#al').innerHTML = rows.length ? rows.map((r) => `<div class="row-item">
        <small>${esc(when(r.at))}</small><b dir="ltr">${esc(r.actor)}</b><span class="badge" dir="ltr">${esc(r.action)}</span><span class="grow" dir="ltr">${esc(r.target)}</span></div>`).join('')
        : `<p class="empty">${t('a.empty')}</p>`;
    }, { order: 'at', max: 200 });
  }
};
