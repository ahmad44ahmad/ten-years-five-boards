/* board 3, the governorates map */
import { EV, YS } from '../core/data.js';
import { st, F, allYears } from '../core/state.js';
import { $, $$, el, R, S, T, box, pt, narrow } from '../core/dom.js';
import { C } from '../core/palette.js';
import { sum, cnt, nf, npos, pc } from '../core/format.js';
import { hov, act, keys, tip, tipHtml } from '../tooltip.js';
import { open } from '../evidence.js';
import { chosen } from '../share.js';
import { PL, NONE, SCARP, CARAVAN, GROUPS, MAPS, UNCOUNTED } from '../../data/copy.js';
import { GOV } from '../../data/context.js';

/* a place's offset from Baha city in km: [east, north] */
const km = k => [(PL[k][2] - PL.ba[2]) * 111.32 * Math.cos(20 * Math.PI / 180), (PL[k][1] - PL.ba[1]) * 110.6];
/* on a phone the names go where the map has room: right, left or top of the place; below it otherwise */
const SIDE = { ba: 'r', bj: 'r', gz: 'r', qu: 'r', aq: 'r', bh: 'l', md: 't', hj: 't' };
/* the two borders between the three bands of GOV, from north to south, in km from Baha city: drawn by eye between the places, for the map alone.
   edge is the lip of the Sarat over Tihama; dawn, where the land goes down to the east */
const edge = [[-60, 64], [-34, 40], [-33.5, 22], [-27, 4], [-12, -11], [3, -21.3], [22, -33], [60, -62]], dawn = [[5, 64], [5, 26], [14, 4], [34, -12], [70, -26]];
const AREA = { 'تهامة': [edge, [[60, -90], [-90, -90], [-90, 64]]], 'شرق السراة': [dawn, [[90, -26], [90, 90], [5, 90]]], 'السراة': [edge, [...dawn].reverse()] };
/* flat shades of the board's own colour: Tihama the deepest, the Sarat the lightest; none is the page's own, or the band would look cut out of the map */
const SHADE = { 'تهامة': [C.t40, .45], 'شرق السراة': [C.t40, .22], 'السراة': [C.white, .6] };
/* where the bands' names stand, clear of every place: on the laptop, on a phone */
const NAMES = { 'تهامة': [[-30, -26], [-30, -28]], 'شرق السراة': [[28, 10], [32, 13]], 'السراة': [[3, 13], [-6, 40]], edge: [[-25.5, -4.4], [-17, -14]] };
/* a border as a soft curve: through the middle of each side, bent towards each corner */
const soft = L => L.slice(1, -1).map(([x, y], i) => { const [a, b] = L[i + 2]; return `Q${x} ${y} ${(x + a) / 2} ${(y + b) / 2}`; }).join('') + 'L' + L.at(-1).join(' ');
/* the caravan's stops that the register names, by date */
const STOPS = EV.filter(e => e.p && e.e.includes(CARAVAN.name)).sort((a, b) => a.iso < b.iso ? -1 : 1);
/* the two points that bend each leg: how far along it and how far to its side, as parts of its length; on the laptop, on a phone. Found by a
   search over every period that holds 2023: no leg may touch a name or a place that is no stop (the checks ask for 3 px) */
const BEND = [[[.39, -.18, .23, -.18], [.4, -.01, .47, -.08], [.55, .14, .89, .25]], [[.26, -.12, .25, -.33], [.32, -.45, .79, .43], [.33, .12, .67, .12]]];
/* for every 10,000 people of the governorate: its events over the decade, or its associations in 2026. The count always comes first; the rate
   sizes, orders and colours nothing, for one event more or less moves it by up to .8. Raghadan has none: its events are its own, the people all Baha's */
const per = (v, p, d) => (v * 1e4 / GOV[p].pop).toFixed(d), PEOPLE = p => `لكل 10 آلاف نسمة (السكان ${nf(GOV[p].pop)}، تعداد 2022)`;
/* a tooltip, as hov() gives it, but not left hanging: the focus that a dialog gives back when the mouse has closed it shows none */
const hint = (n, html) => { const show = hov(n, html); n.addEventListener('focus', () => { if (!n.matches(':focus-visible,:hover')) tip.style.display = 'none'; }); return show; };
/* the group of an event in the dot chart, in this order: a place is named, then the centre is concerned, then who leads */
const group = e => e.p ? 'p' : e.c ? 'c' : e.l === 'em' ? 'em' : e.l === 'br' || e.l === 'mi' ? 'br' : 'ot';
let seen = new Set();
/* the play button starts the map from an empty set, so every dot pops in again */
export const resetSeen = () => { seen = new Set(); };
export function map() {
  const s = $('#map'), [w, h] = box(s), slim = narrow(), f = slim ? 14 : R(), es = F(), k = slim ? (w - 4.4 * f) / 84 : Math.min((w - 5 * f) / 84, (h - 7.2 * f) / 74.3), cx = w * .5 + 8 * k, cy = (slim ? 4.2 : 2.4) * f + 28.4 * k, now = new Set(), npo = st.read === 'npo', rate = st.read === 'pop' && !chosen();
  const cp = S(S(s, 'defs', {}), 'clipPath', { id: 'mc' }); S(cp, 'rect', { x: 0, y: 0, width: w, height: h, rx: 8 });
  // the three bands, the lip of the Sarat, and over them the distance rings every 20 km: all clipped to the card
  const land = S(s, 'g', { 'clip-path': 'url(#mc)' }), at = ([e, n]) => [cx + e * k, cy - n * k], way = L => 'M' + at(L[0]).join(' ') + soft(L.map(at));
  Object.entries(AREA).forEach(([b, [one, two]]) => S(land, 'path', { 'data-band': b, d: way(one) + (b === 'السراة' ? way(two).replace('M', 'L') : 'L' + two.map(q => at(q).join(' ')).join('L')) + 'Z', fill: SHADE[b][0], 'fill-opacity': SHADE[b][1] }));
  S(land, 'path', { d: way(edge), fill: 'none', stroke: C.b60, 'stroke-width': 2 });
  [60, 40, 20].forEach(d => S(land, 'circle', { cx, cy, r: d * k, fill: 'none', stroke: C.b60, 'stroke-opacity': .4, 'stroke-dasharray': '2 4' }));
  (slim ? [[20, 1], [40, 1.85], [60, -2.3]] : [[20, 1.57], [40, 1.57], [60, -1.95]]).forEach(([d, a]) => { const [x, y] = pt(cx, cy, d * k, a); if (x > 2 * f) T(s, slim ? Math.min(x, w - 1.6 * f) : x, y, d + ' كم', { c: C.b80, halo: C.white }); });
  // a band counts the events of its named places; where there is none it says nothing, for two events name «القطاع التهامي» and no governorate
  Object.keys(AREA).forEach(b => { const [x, q] = at(NAMES[b][+slim]), y = Math.max(q, 1.6 * f), v = es.filter(e => e.p && GOV[e.p].band === b); T(s, x, y - .6 * f, b, { s: 1.1 * f, w: 600, c: C.b80 }); if (!npo && v.length) T(s, x, y + .6 * f, cnt(v.length), { c: C.b80 }).dataset.of = b; });
  T(s, ...at(NAMES.edge[+slim]), SCARP, { c: C.b80 });
  Object.keys(PL).forEach(p => { const [dx, dy] = km(p); if (p !== 'ba') S(s, 'line', { x1: cx, y1: cy, x2: cx + dx * k, y2: cy - dy * k, stroke: C.t40, 'stroke-width': 1.5 }); });
  // the caravan: its named stops joined by date; dashed, for the stops between them are not named
  const stops = st.t === CARAVAN.topic && !npo ? STOPS.filter(e => es.includes(e)) : [], day = Object.fromEntries(stops.map(e => [e.p, +e.iso.slice(8) + '/' + e.mo]));
  stops.slice(1).forEach((e, i) => { const [x0, y0] = at(km(stops[i].p)), [x1, y1] = at(km(e.p)), [u, a, v, b] = BEND[+slim][i], by = (t, c) => `${x0 + t * (x1 - x0) + c * (y0 - y1)} ${y0 + t * (y1 - y0) + c * (x1 - x0)} `; S(s, 'path', { class: 'way', d: `M${x0} ${y0}C${by(u, a)}${by(v, b)}${x1} ${y1}`, fill: 'none', stroke: C.navy, 'stroke-width': 2, 'stroke-dasharray': '7 5' }); });
  $('#mn').innerHTML = (npo ? MAPS.npo : rate ? MAPS.rate : st.read === 'pop' ? MAPS.some : MAPS.events) + (stops.length ? '<br>' + MAPS.caravan(stops.length) : '');
  const r = slim ? w / 105 : Math.max(4.5, .42 * f), g0 = r * 2.35;
  Object.keys(PL).forEach(p => {
    const [dx, dy] = km(p), x = cx + dx * k, y = cy - dy * k, v = npo ? [] : es.filter(e => e.p === p).sort((a, b) => a.iso < b.iso ? -1 : 1), g = S(s, 'g', { 'data-p': p });
    // the disc's edge: round its dots, or by the area of its associations
    const e = npo ? g0 * .33 * Math.sqrt(GOV[p].n26) : (v.length ? g0 * .62 * Math.sqrt(v.length) + r : r * 1.6) + 5;
    S(g, 'circle', { cx: x, cy: y, r: e, fill: npo ? C.teal : C.white, stroke: npo || v.length ? C.teal : C.b60, 'stroke-width': 1.5 });
    // its name (the associations are the whole governorate's), and its count with what is between brackets
    const name = npo ? GOV[p].name.replace(/ \(.*/, '') : PL[p][0], count = npo ? npos(GOV[p].n26) : v.length ? cnt(v.length) : NONE, own = rate && p === 'ba', by = npo ? `(${per(GOV[p].n26, p, 2)})` : own ? `(${UNCOUNTED})` : rate ? `(${per(v.length, p, 1)})` : '';
    // the place's events in a sunflower spiral, oldest at the centre
    v.forEach((e, i) => { const a = i * 2.39996, q = v.length === 1 ? 0 : g0 * .6 * Math.sqrt(i + .35), c = S(g, 'circle', { cx: x + q * Math.cos(a), cy: y + q * Math.sin(a), r, fill: e.m ? C.or : C.navy }); now.add(e.i); if (!seen.has(e.i)) c.classList.add('pop'); hint(c, tipHtml(e.w, e.e)); });
    if (slim) {
      // under the name a line each; over a place or to its left, where a wide line would reach the next disc, «no event» takes two. Three lines under a place stand closer (low): the next disc may be near
      const side = SIDE[p], lines = [...(count === NONE && side && side !== 'r' ? NONE.split(/ (?=\S+$)/) : [count]), by].filter(Boolean), low = !side && lines.length > 1, step = low ? 1.06 : 1.15, tx = side === 'r' ? x + e + .4 * f : side === 'l' ? x - e - .4 * f : x, ty = side === 't' ? y - e - (.75 + 1.15 * (lines.length + !!day[p])) * f : side ? y - .55 * f : y + e + (low ? .68 : .8) * f, at = side === 'r' ? 'right' : side === 'l' ? 'left' : 'mid';
      T(g, tx, ty, name, { s: f, w: 800, at, halo: C.white }); lines.forEach((t, i) => T(g, tx, ty + step * (i + 1) * f, t, { s: 13, at, halo: C.white }));
      if (day[p]) T(g, tx, ty + 1.15 * (lines.length + 1) * f, day[p], { s: 13, w: 600, at, halo: C.white }).classList.add('day');
      S(g, 'circle', { cx: x, cy: y, r: Math.max(e, 22), fill: 'transparent' });
    } else {
      const ly = y + e + .95 * f; T(g, x, ly, name, { s: 1.1 * f, w: 800, halo: C.white }); const t = T(g, x, ly + 1.2 * f, count + (by ? ' ' : ''), { halo: C.white });
      if (own) T(g, x, ly + 2.4 * f, by, { halo: C.white }); else if (by) S(t, 'tspan', { direction: 'ltr', style: 'unicode-bidi:isolate' }, by); // in one piece, or the digits' halo covers a bracket
      if (day[p]) T(g, x, ly + 2.4 * f, day[p], { w: 600, halo: C.white }).classList.add('day');
    }
    // associations are no events: such a place is a picture with a tooltip, and opens nothing
    if (npo) { const says = `${count} في نوفمبر 2026. ${by.slice(1, -1)} ${PEOPLE(p)}.`; hint(g, tipHtml(name, says)); keys(g, `${name}، ${says}`); }
    else if (v.length) {
      const none = '، والمعدل ' + UNCOUNTED;
      act(g, name + ' ' + count + (own ? none : rate ? `، ${by.slice(1, -1)} لكل 10 آلاف نسمة` : '') + (day[p] ? '، محطة القافلة في ' + day[p] : ''), () => open(name, v));
      // over the disc, its names and between its dots: a dot's own tooltip hides this one, and the way back to the disc shows it again
      if (rate) g.addEventListener('pointerover', hint(g, tipHtml(name, count + (own ? none : `، ${by.slice(1, -1)} ${PEOPLE(p)}`) + '.')));
    }
  });
  if (!npo) seen = now;
  const yr = st.y0 === st.y1 ? String(st.y0) : allYears() ? '' : st.y0 === 2016 ? 'حتى ' + st.y1 : `من ${st.y0} إلى ${st.y1}`, long = yr.length > 8;
  if (yr && !npo) T(s, w - f, (slim ? 1.1 : long ? 1.3 : 1.8) * f, yr, { s: (slim ? (long ? 1.15 : 1.4) : long ? 1.25 : 2.6) * f, w: 800, at: 'left' });
  T(s, 1.2 * f, h - 1.2 * f, 'الحلقات بُعد مباشر عن مدينة الباحة', { at: 'right', c: C.b80 });
  // the side matrix: places by how often the whole register names them
  const ks = Object.keys(PL).sort((a, b) => EV.filter(e => e.p === b).length - EV.filter(e => e.p === a).length), o = [el('div'), ...YS.map(y => el('div', 'yl', String(y))), el('div')];
  ks.forEach(p => { const v = es.filter(e => e.p === p), l = el('button', 'lb', p === 'ba' ? 'رغدان' : PL[p][0]); act(l, PL[p][0], () => v.length && open(PL[p][0], v)); o.push(l); YS.forEach(y => { const c = v.filter(e => e.y === y), b = el(c.length ? 'button' : 'div', 'c' + (c.length ? ' f' : '') + (sum(c, 'm') ? ' m' : ''), c.length || ''); if (c.length) { act(b, PL[p][0] + ' ' + y, () => open(PL[p][0] + ' ' + y, c)); hint(b, tipHtml(`${PL[p][0]}، ${y}`, cnt(c.length))); } o.push(b); }); o.push(el('div', '', String(v.length))); });
  $('#pm').replaceChildren(...o);
  const nm = es.filter(e => e.p).length; $('#wh').textContent = `${nm} من ${cnt(es.length).replace('لا أحداث', '0').replace('حدثان', 'حدثين')} ذُكر ${['', 'فيه', 'فيهما'][es.length] || 'فيها'} المكان`;
  dots(es);
}
/* the dot chart and its key. The key's buttons are made once, so that the one in focus keeps it while the years play; a press on a dot does what
   its button does */
function dots(es) {
  const by = Object.fromEntries(GROUPS.map(([w]) => [w, es.filter(e => group(e) === w)])), key = $('#wk'), dot = w => { const i = el('i'); i.dataset.w = w; return i; };
  $('#wf').replaceChildren(...GROUPS.flatMap(([w]) => by[w].map(() => dot(w))));
  if (!key.childElementCount) {
    key.append(...GROUPS.map(([w, name]) => { const li = el('li'), b = el('button', '', `<span>${name}</span><b></b>`); b.prepend(dot(w)); b.onclick = () => open(name, b._v); li.append(b); return li; }));
    $('#wf').onclick = ev => { const w = ev.target.dataset.w; if (w) $$('#wk button')[GROUPS.findIndex(g => g[0] === w)].click(); };
  }
  // the share of what is shown: under ten events there is none
  $$('#wk button').forEach((b, i) => { const [w, name] = GROUPS[i], v = b._v = by[w], part = es.length < 10 ? '' : ` (${pc(v.length, es.length)})`; b.disabled = !v.length; b.lastChild.innerHTML = v.length + part; b.setAttribute('aria-label', `${name}، ${cnt(v.length)}${part.replace(/<[^>]+>/g, '')}`); });
}
