import { watch, add, patch, remove, uploadImage, logAction } from '../api.js';
import { esc, toast, fail } from '../ui.js';
import { t } from '../../../js/language.js';

const TEXT = ['title', 'title_ar', 'title_en', 'desc', 'desc_ar', 'desc_en', 'price', 'discountPrice', 'duration', 'image'];
const safeImg = (u) => (/^https:\/\//.test(u || '') ? u : '');

export default {
  mount(el) {
    let rows = [], editId = null;
    el.innerHTML = `<form id="of" class="form panel">
        <select name="category"><option value="travel">${t('bk.travel')}</option><option value="institute">${t('nav.institute')}</option></select>
        <input name="title" required maxlength="120" placeholder="${t('a.title_ku')}">
        <input name="title_ar" maxlength="120" placeholder="${t('a.title_ar')}">
        <input name="title_en" maxlength="120" placeholder="${t('a.title_en')}">
        <textarea name="desc" rows="2" maxlength="500" placeholder="${t('a.desc_ku')}"></textarea>
        <textarea name="desc_ar" rows="2" maxlength="500" placeholder="${t('a.desc_ar')}"></textarea>
        <textarea name="desc_en" rows="2" maxlength="500" placeholder="${t('a.desc_en')}"></textarea>
        <div class="row3"><input name="price" required maxlength="30" placeholder="${t('a.price')}"><input name="discountPrice" maxlength="30" placeholder="${t('a.discount')}"><input name="duration" maxlength="60" placeholder="${t('a.duration')}"></div>
        <input name="image" dir="ltr" maxlength="500" placeholder="${t('a.image')}">
        <input type="file" name="file" accept="image/jpeg,image/png,image/webp">
        <div class="row"><button class="btn btn-gold" type="submit">${t('a.save')}</button><button type="button" class="btn btn-ghost" id="oc" hidden>${t('a.cancel')}</button></div>
      </form><div id="ol" class="grid"></div>`;
    const form = el.querySelector('#of');

    const reset = () => { editId = null; form.reset(); el.querySelector('#oc').hidden = true; };
    const draw = () => {
      el.querySelector('#ol').innerHTML = rows.length ? rows.map((r) => `<article class="card">
        <div>${safeImg(r.image) ? `<img src="${esc(r.image)}" alt="" loading="lazy">` : ''}<div class="card-body"><h3>${esc(r.title)}</h3><p>${esc(r.desc)}</p></div></div>
        <footer><div class="price"><b>${esc(r.discountPrice || r.price)}</b><small>${esc(r.category)}</small></div>
          <div class="row"><button type="button" class="btn btn-ghost" data-edit="${esc(r.id)}">${t('a.edit')}</button>
          <button type="button" class="btn btn-ghost bad" data-del="${esc(r.id)}">${t('a.delete')}</button></div></footer></article>`).join('')
        : `<p class="empty">${t('a.empty')}</p>`;
    };

    el.onclick = async (e) => {
      if (e.target.closest('#oc')) return reset();
      const edit = e.target.closest('[data-edit]')?.dataset.edit;
      if (edit) {
        const r = rows.find((x) => x.id === edit);
        if (!r) return;
        editId = edit; form.elements.category.value = r.category;
        TEXT.forEach((k) => { form.elements[k].value = r[k] || ''; });
        el.querySelector('#oc').hidden = false; form.scrollIntoView(); return;
      }
      const del = e.target.closest('[data-del]')?.dataset.del;
      if (!del || !confirm(t('a.confirm'))) return;
      try { await remove('offers', del); logAction('offer.delete', del); toast(t('a.deleted')); } catch (err) { fail(err); }
    };

    el.onsubmit = async (e) => {
      e.preventDefault();
      const btn = form.querySelector('[type=submit]');
      btn.disabled = true;
      try {
        const d = Object.fromEntries(new FormData(form));
        const payload = { category: d.category };
        TEXT.forEach((k) => { payload[k] = String(d[k] || '').trim(); });
        if (d.file && d.file.size) payload.image = await uploadImage(d.file);
        if (editId) { await patch('offers', editId, payload); logAction('offer.update', editId); }
        else { const r = await add('offers', { ...payload, createdAt: Date.now() }); logAction('offer.create', r.id); }
        reset(); toast(t('a.saved'));
      } catch (err) { fail(err); }
      finally { btn.disabled = false; }
    };
    return watch('offers', (r, err) => { if (err) return fail(err); rows = r; draw(); });
  }
};
