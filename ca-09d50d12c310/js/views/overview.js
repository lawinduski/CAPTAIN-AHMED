import { watch } from '../api.js';
import { t } from '../../../js/language.js';

const TILES = [
  ['bookings', 'a.stat.bookings', (r) => r.filter((x) => x.status === 'new').length, {}],
  ['messages', 'a.stat.messages', (r) => r.filter((x) => x.status === 'new').length, {}],
  ['offers', 'a.stat.offers', (r) => r.length, {}],
  ['visas', 'a.stat.visas', (r) => r.length, { order: 'code', dir: 'asc' }]
];

export default {
  mount(el, ctx) {
    const tiles = TILES.filter(([p]) => ctx.can(p));
    el.innerHTML = `<div class="stats">${tiles.map(([p, k]) => `<div class="stat"><b id="s-${p}">…</b><span>${t(k)}</span></div>`).join('')}</div>`;
    const stops = tiles.map(([p, , count, opts]) =>
      watch(p, (rows, err) => { el.querySelector(`#s-${p}`).textContent = err ? '–' : count(rows); }, opts));
    return () => stops.forEach((s) => s());
  }
};
