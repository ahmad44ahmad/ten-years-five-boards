/* board 3, the governorates map */
import { EV, YS } from '../core/data.js';
import { st, F, allYears } from '../core/state.js';
import { $, el, R, S, T, box, pt, narrow } from '../core/dom.js';
import { C } from '../core/palette.js';
import { sum, cnt } from '../core/format.js';
import { hov, act, tipHtml } from '../tooltip.js';
import { open } from '../evidence.js';
import { PL } from '../../data/copy.js';

/* a place's offset from Baha city in km: [east, north] */
const km = k => [(PL[k][2] - PL.ba[2]) * 111.32 * Math.cos(20 * Math.PI / 180), (PL[k][1] - PL.ba[1]) * 110.6];
/* on a phone the names go where the map has room: right, left or top of the place; below it otherwise */
const SIDE = { ba: 'r', bj: 'r', gz: 'r', qu: 'r', aq: 'r', bh: 'l', md: 't' };
let seen = new Set();
/* the play button starts the map from an empty set, so every dot pops in again */
export const resetSeen = () => { seen = new Set(); };
export function map() {
  const s = $('#map'), [w, h] = box(s), slim = narrow(), f = slim ? 14 : R(), es = F(), k = slim ? (w - 4.4 * f) / 84 : Math.min((w - 5 * f) / 84, (h - 7.2 * f) / 74.3), cx = w * .5 + 8 * k, cy = (slim ? 3.6 : 2.4) * f + 28.4 * k, now = new Set();
  // distance rings every 20 km, clipped to the card
  [60, 40, 20].forEach(d => { S(s, 'circle', { cx, cy, r: d * k, fill: C.white, 'fill-opacity': .28, 'clip-path': 'url(#mc)' }); });
  const cp = S(S(s, 'defs', {}), 'clipPath', { id: 'mc' }); S(cp, 'rect', { x: 0, y: 0, width: w, height: h, rx: 8 });
  (slim ? [[20, 1.9], [40, 1.85], [60, -2.3]] : [[20, 1.57], [40, 1.57], [60, -1.95]]).forEach(([d, a]) => { const [x, y] = pt(cx, cy, d * k, a); if (x > 2 * f) T(s, x, y, d + ' كم', { c: C.b80, halo: C.white }); });
  Object.keys(PL).forEach(p => { const [dx, dy] = km(p); if (p !== 'ba') S(s, 'line', { x1: cx, y1: cy, x2: cx + dx * k, y2: cy - dy * k, stroke: C.t40, 'stroke-width': 1.5 }); });
  const r = slim ? w / 105 : Math.max(4.5, .42 * f), g0 = r * 2.35;
  Object.keys(PL).forEach(p => {
    const [dx, dy] = km(p), x = cx + dx * k, y = cy - dy * k, v = es.filter(e => e.p === p).sort((a, b) => a.iso < b.iso ? -1 : 1), rad = v.length ? g0 * .62 * Math.sqrt(v.length) + r : r * 1.6, g = S(s, 'g', {});
    S(g, 'circle', { cx: x, cy: y, r: rad + 5, fill: C.white, stroke: v.length ? C.teal : C.b60, 'stroke-width': 1.5 });
    // the place's events in a sunflower spiral, oldest at the centre
    v.forEach((e, i) => { const a = i * 2.39996, q = v.length === 1 ? 0 : g0 * .6 * Math.sqrt(i + .35), c = S(g, 'circle', { cx: x + q * Math.cos(a), cy: y + q * Math.sin(a), r, fill: e.m ? C.or : C.navy }); now.add(e.i); if (!seen.has(e.i)) c.classList.add('pop'); hov(c, tipHtml(e.w, e.e)); });
    if (slim) {
      const side = SIDE[p], e = rad + 5, tx = side === 'r' ? x + e + .4 * f : side === 'l' ? x - e - .4 * f : x, ty = side === 't' ? y - e - 1.9 * f : side ? y - .55 * f : y + e + .8 * f, at = side === 'r' ? 'right' : side === 'l' ? 'left' : 'mid';
      T(g, tx, ty, PL[p][0], { s: f, w: 800, at, halo: C.white }); T(g, tx, ty + 1.15 * f, v.length ? cnt(v.length) : 'لا حدث باسمها', { s: 13, at, halo: C.white });
      S(g, 'circle', { cx: x, cy: y, r: Math.max(e, 22), fill: 'transparent' });
      if (v.length) act(g, PL[p][0] + ' ' + cnt(v.length), () => open(PL[p][0], v));
      return;
    }
    const ly = y + rad + 5 + .95 * f; T(g, x, ly, PL[p][0], { s: 1.1 * f, w: 800, halo: C.white }); T(g, x, ly + 1.2 * f, v.length ? cnt(v.length) : 'لا حدث باسمها', { halo: C.white });
    if (v.length) act(g, PL[p][0] + ' ' + cnt(v.length), () => open(PL[p][0], v));
  });
  seen = now;
  const yr = st.y0 === st.y1 ? String(st.y0) : allYears() ? '' : st.y0 === 2016 ? 'حتى ' + st.y1 : `من ${st.y0} إلى ${st.y1}`, long = yr.length > 8;
  if (yr) T(s, w - f, (slim ? 1.1 : long ? 1.3 : 1.8) * f, yr, { s: (slim ? (long ? 1.15 : 1.4) : long ? 1.25 : 2.6) * f, w: 800, at: 'left' });
  T(s, 1.2 * f, h - 1.2 * f, 'الحلقات بُعد مباشر عن مدينة الباحة', { at: 'right', c: C.b80 });
  // the side matrix: places by how often the whole register names them
  const ks = Object.keys(PL).sort((a, b) => EV.filter(e => e.p === b).length - EV.filter(e => e.p === a).length), o = [el('div'), ...YS.map(y => el('div', 'yl', String(y))), el('div')];
  ks.forEach(p => { const v = es.filter(e => e.p === p), l = el('button', 'lb', p === 'ba' ? 'رغدان' : PL[p][0]); act(l, PL[p][0], () => v.length && open(PL[p][0], v)); o.push(l); YS.forEach(y => { const c = v.filter(e => e.y === y), b = el(c.length ? 'button' : 'div', 'c' + (c.length ? ' f' : '') + (sum(c, 'm') ? ' m' : ''), c.length || ''); if (c.length) { act(b, PL[p][0] + ' ' + y, () => open(PL[p][0] + ' ' + y, c)); hov(b, tipHtml(`${PL[p][0]}، ${y}`, cnt(c.length))); } o.push(b); }); o.push(el('div', '', String(v.length))); });
  $('#pm').replaceChildren(...o);
  const nm = es.filter(e => e.p).length; $('#wh').textContent = `${nm} من ${cnt(es.length).replace('لا أحداث', '0')} ذُكر فيها المكان`;
  $('#wf').replaceChildren(...[...es].sort((a, b) => !!b.p - !!a.p).map(e => el('i', e.p ? 'f' : '')));
}
