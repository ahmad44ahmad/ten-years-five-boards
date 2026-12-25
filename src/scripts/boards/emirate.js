/* board 5, the emirate lens */
import { D, EV } from '../core/data.js';
import { st } from '../core/state.js';
import { $, el, R, S, T, box, arc, narrow } from '../core/dom.js';
import { C } from '../core/palette.js';
import { sum, cnt } from '../core/format.js';
import { hov, act, tipHtml } from '../tooltip.js';
import { open } from '../evidence.js';
import { CLASSES, MEET, PLANS } from '../../data/copy.js';

/* a year's leading classes, from the workbook's own words: «توطين (5)، جائزة (4)، استراتيجية (2)» */
const X = D.xl.map(r => ({ ...r, k: r.k.split('، ').map(s => s.match(/^(.+) \((\d+)\)$/).slice(1)) }));
/* the ministry's share of the emirate's events over a span of years (index a to b) */
const share = (a, b) => { const r = X.slice(a, b); return sum(r, 'x') / sum(r, 'v'); };
/* three scales, each its own: the columns' height by the largest year of posts, the circles' area by the largest year of events (the key
   gives both numbers, and says that they do not compare), and the length of the classes' bars by the largest class of any year */
const PMAX = Math.max(...X.map(r => r.p)), VMAX = Math.max(...X.map(r => r.v)), KMAX = Math.max(...X.flatMap(r => r.k.map(k => +k[1])));

export function lens() {
  // the texts first: the drawing's height is what they leave
  plans(); const r = X.find(a => a.y === st.yr); card(r);
  // a year chosen by the keyboard keeps the focus: the drawing it stands in is made anew
  const s = $('#lens'), held = s.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
  const [w, h] = box(s), slim = narrow(), f = slim ? 14 : R(), cw = (w - 3.2 * f) / 11, up = slim ? 10 * f : h * .54, base = up - .3 * f, foot = base - 2.4 * f, H = foot - 1.7 * f, x = i => w - 3.2 * f - cw * (i + .5), y0 = h - 1.2 * f, y1 = up + (slim ? 4 : 2.8) * f, Y = v => y0 - (y0 - y1) * v / .6;
  // the largest circles whose years all stand inside their own columns, 3 px over the foot
  const tall = p => H * p / PMAX, rm = Math.min(cw * .42, ...X.map(r => (tall(r.p) - 5) / (2 * Math.sqrt(r.v / VMAX)))), q = v => rm * Math.sqrt(v / VMAX);
  [0, .2, .4, .6].forEach(v => { S(s, 'line', { x1: 0, x2: w - 3.2 * f, y1: Y(v), y2: Y(v), stroke: C.navy3 }); T(s, w - 2.9 * f, Y(v), Math.round(v * 100) + '%', { at: 'right', c: C.b20 }); });
  // the two periods' average share: 2016-2022 and 2023-2026
  [[0, 7, share(0, 7)], [7, 11, share(7, 11)]].forEach(([a, b, v], n) => { S(s, 'rect', { x: x(b - 1) - cw / 2 + 4, y: Y(v), width: cw * (b - a) - 8, height: y0 - Y(v), fill: n ? C.teal : C.b80, 'fill-opacity': .45 }); S(s, 'line', { x1: x(a) + cw / 2 - 4, x2: x(b - 1) - cw / 2 + 4, y1: Y(v), y2: Y(v), stroke: C.white, 'stroke-width': 2 }); T(s, x(b - 1) - cw / 2 + .6 * f, y0 - f, Math.round(v * 100) + '%', { at: 'right', w: 800, s: 1.9 * f, c: C.white }); });
  const cap = ['حصة التقاطع مع الوزارة من أحداث كل سنة،', 'والخط الأبيض متوسط الفترة'];
  (slim ? cap : [cap.join(' ')]).forEach((t, i) => T(s, slim ? w - .2 * f : w - 3.6 * f, up + (slim ? 1.1 + 1.3 * i : 1.7) * f, t, { at: 'left', c: C.white, w: 600, ...(slim ? { s: f } : {}) }));
  const P = X.map((r, i) => [x(i), Y(r.x / r.v)]); S(s, 'path', { d: 'M' + P.map(p => p.join(' ')).join('L'), fill: 'none', stroke: C.or, 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
  X.forEach((r, i) => { const on = st.yr === r.y, g = S(s, 'g', {}), top = foot - tall(r.p), cx = x(i), half = cw * .44; if (on) S(g, 'rect', { x: cx - cw / 2 + 1, y: 0, width: cw - 2, height: h, rx: 6, fill: C.white, 'fill-opacity': .1 });
    // the posts, a quiet column behind; before it the events, and in them those shared with the ministry
    S(g, 'rect', { class: 'posts', x: cx - half, y: top, width: 2 * half, height: tall(r.p), fill: C.navy3 }); S(g, 'line', { x1: cx - half, x2: cx + half, y1: top, y2: top, stroke: C.b40, 'stroke-width': 2 });
    [['events', r.v, C.t40], ['shared', r.x, C.or]].forEach(([c, v, fill]) => S(g, 'circle', { class: c, cx, cy: foot - 3 - q(v), r: q(v), fill }));
    T(g, cx, top - .8 * f, String(r.p), { c: C.b20 }); T(g, cx, base - 1.4 * f, String(r.y), { w: on ? 800 : 600, s: slim ? Math.max(12, Math.min(f, .46 * cw)) : 1.05 * f, c: C.white }); S(g, 'circle', { cx: P[i][0], cy: P[i][1], r: on ? 7 : 5, fill: C.or, stroke: C.navy, 'stroke-width': 2 });
    const hit = S(g, 'rect', { x: cx - cw / 2, y: 0, width: cw, height: h, fill: 'transparent' }); act(hit, 'سنة ' + r.y, () => { st.yr = r.y; lens(); }); hov(hit, tipHtml(r.y, `${r.p} منشوراً، ${cnt(r.v)}، تقاطع منها ${r.x}`)); if (on && held) hit.focus({ preventScroll: true }); });
}

/* the selected year's card. Its button leads to the events of the register in which the emirate meets the ministry: another count, and it says so */
function card(r) {
  const met = EV.filter(e => e.y === r.y && e.x === 1), hd = el('div', 'hd'), foot = el('div', 'ft', '<svg class="yd"></svg>'), to = el('div'), b = el('button', 'clr', MEET.button(met.length));
  b.onclick = () => open(MEET.list(r.y), met); to.append(b, el('p', 'note', MEET.note)); foot.append(to);
  hd.append(el('p', 'yy', String(r.y)), el('p', 'note', 'الفترة الهجرية ' + (r.h.split('-').length > 1 ? 'من ' + r.h.split('-')[0] + ' إلى ' + r.h.split('-')[1] : r.h)));
  $('#yc').replaceChildren(hd,
    el('dl', '', `<div><dt>منشورات مفحوصة</dt><dd>${r.p}</dd></div><div><dt>أحداث موثقة</dt><dd>${r.v}</dd></div><div><dt>تقاطعات مع الوزارة</dt><dd>${r.x}</dd></div><div><dt>أحداث لكل 100 منشور</dt><dd>${(100 * r.v / r.p).toFixed(1)}</dd></div>`),
    el('p', 'note', `<b>${CLASSES}</b>`), el('ul', 'cl', r.k.map(([name, n]) => `<li><span>${name}</span><i><u style="width:${(100 * n / KMAX).toFixed(1)}%"></u></i><b>${n}</b></li>`).join('')), foot);
  const d = $('.yd'), [dw, dh] = box(d), p = Math.min(dw, dh) / 2 - 2, q = r.x / r.v, two = [[q, C.or], [1 - q, C.b40]].sort((m, n) => n[0] - m[0]), a = 2 * Math.PI * two[0][0]; S(d, 'path', { d: arc(dw / 2, dh / 2, p * .68, p, .02, a - .02), fill: two[0][1] }); S(d, 'path', { d: arc(dw / 2, dh / 2, p * .68, p, a + .02, 2 * Math.PI - .02), fill: two[1][1] }); T(d, dw / 2, dh / 2 - .12 * p, Math.round(100 * r.x / r.v) + '%', { s: Math.max(14, .42 * p), w: 800 }); if (p > 45) T(d, dw / 2, dh / 2 + .26 * p, 'تقاطع', { c: 'var(--mut)' });
}

/* the plans strip is static: built once */
function plans() {
  if ($('#st').childElementCount) return;
  const us = (t, sub, a) => { const d = el('div', '', `<h2>${t}</h2><p class="note">${sub}</p>`), u = el('div', 'us'); a.forEach(([n, l]) => { const c = el('div', '', `<b>${n}</b> <span>${l}</span><div class="dots">${'<i></i>'.repeat(n)}</div>`); c.style.setProperty('--f', Math.max(n, 26)); u.append(c); }); d.append(u); return d; };
  const of = (t, sub, a) => { const d = el('div', 'of', `<h2>${t}</h2><p class="note">${sub}</p>`), u = el('ul'); a.forEach(([n, l]) => u.append(el('li', '', `<b><span dir="ltr">${n}</span></b><span>${l}</span>`))); d.append(u); return d; };
  $('#st').append(...PLANS.units.map(a => us(...a)), ...PLANS.figures.map(a => of(...a)));
}
