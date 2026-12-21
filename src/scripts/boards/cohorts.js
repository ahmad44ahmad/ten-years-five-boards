/* board 4, programme cohorts: lanes, cohort matrix, survival */
import { D, BY, YS } from '../core/data.js';
import { st } from '../core/state.js';
import { $, el, R, S, T, box, narrow } from '../core/dom.js';
import { C } from '../core/palette.js';
import { sum, ltr, pc, form, cntPts } from '../core/format.js';
import { hov, act, keys, tipHtml } from '../tooltip.js';
import { open } from '../evidence.js';

/* the tracked programmes, each with its events by year; oldest cohort first, then the longest-lived */
export const TH = D.th.map(t => { const c = {}; t.ids.forEach(i => { const e = BY.get(i); (c[e.y] ||= []).push(e); }); return { ...t, c }; }).sort((a, b) => a.a - b.a || b.z - a.z || Object.keys(b.c).length - Object.keys(a.c).length);
const CO = [...new Set(TH.map(t => t.a))];
let lanes = null;
export function cohort() {
  const g = $('#ln'), pos = y => 100 * y / 11 + .75;
  // the lanes are built once; a change of order only slides them (a CSS transition)
  if (!lanes) {
    const hd = el('div', 'r hd', '<span></span><span></span>'), tk = el('div', 'tk'); hd.append(tk); g.append(hd); lanes = [];
    YS.forEach((y, i) => { const n = el('span'); n.style.insetInlineStart = 100 * i / 11 + '%'; tk.append(n); lanes.push({ hd: n, i }); });
    let last = 0;
    TH.forEach(t => { const r = el('div', 'r' + (t.a !== last ? ' g' : '') + (t.z < 2025 ? ' out' : ''), `<span class="co">${t.a !== last ? t.a : ''}</span>`), nm = el('button', 'nm', t.n), k = el('div', 'tk'); last = t.a; act(nm, t.n, () => open(t.n, t.ids.map(i => BY.get(i))));
      const u = el('u'); u.style.width = 100 * (t.z - t.a) / 11 + '%'; k.append(u); lanes.push({ n: u, y: t.a, a: t.a, o: 4 });
      Object.keys(t.c).map(Number).forEach(y => { const v = t.c[y], b = el('b', sum(v, 'm') ? 'm' : '', String(v.length)); hov(b, tipHtml(`${t.n}، ${y}`, cntPts(v.length, sum(v, 'm')))); act(b, t.n + ' ' + y, () => open(t.n + ' ' + y, v)); k.append(b); lanes.push({ n: b, y, a: t.a, o: 0 }); });
      r.append(nm, k); g.append(r); });
  }
  lanes.forEach(l => { if (l.hd) l.hd.innerHTML = st.age ? (l.i ? ltr('+' + l.i) : 'البداية') : 2016 + l.i; else l.n.style.insetInlineStart = pos(st.age ? l.y - l.a : l.y - 2016) + l.o + '%'; });
  const o = [el('div', 'lb note', 'الفوج'), ...YS.map((_, i) => el('div', 'note', i ? '+' + i : narrow() ? '0' : 'البداية'))];
  o.slice(2).forEach(n => n.dir = 'ltr');
  CO.forEach(c => { const v = TH.filter(t => t.a === c), l = el('button', 'lb', `<span><b>${c}</b> ${form(v.length, 'برنامج', 'برنامجان', 'برامج', 'برنامجاً', 'برنامج')}</span>`); act(l, 'فوج ' + c, () => open('فوج ' + c, [...new Set(v.flatMap(t => t.ids))].map(i => BY.get(i)))); o.push(l);
    YS.forEach((_, k) => { const b = el('div'); if (c + k <= 2026) { const n = v.filter(t => t.c[c + k]).length, q = n / v.length; b.textContent = n || ''; b.style.background = !n ? C.line : q <= .4 ? C.t20 : q < .7 ? C.t40 : q < 1 ? C.teal : C.navy; b.style.color = q < .7 ? C.navy : C.white; hov(b, tipHtml(`فوج ${c}، سنة ${c + k}`, `ظهر ${n} من ${v.length}`)); } o.push(b); }); });
  $('#co').replaceChildren(...o);
  // survival: of the 13 programmes that began by 2019, the share still appearing k years on
  const s = $('#surv'), [w, h] = box(s), f = R(), pr = 3.2 * f, pb = 2.9 * f, W = w - pr - 1.5 * f, H = h - pb - 1.4 * f, X = k => w - pr - W * k / 7, Y = v => 1.2 * f + H * (1 - v);
  [0, .5, 1].forEach(v => { S(s, 'line', { x1: X(0), x2: X(7), y1: Y(v), y2: Y(v), stroke: C.b20 }); T(s, w - 2.7 * f, Y(v), 100 * v + '%', { at: 'right', c: 'var(--mut)' }); });
  const q = YS.slice(0, 8).map((_, k) => { const e = TH.filter(t => t.a <= 2019); return { k, n: e.length, v: e.filter(t => t.z - t.a >= k).length }; }), p = q.map(d => `${X(d.k)} ${Y(d.v / d.n)}`);
  S(s, 'path', { d: `M${X(0)} ${Y(0)}L${p.join('L')}L${X(7)} ${Y(0)}Z`, fill: C.t20, 'fill-opacity': .6 }); S(s, 'path', { d: 'M' + p.join('L'), fill: 'none', stroke: C.navy, 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
  q.forEach(d => { const big = [5, 7].includes(d.k), c = S(s, 'circle', { cx: X(d.k), cy: Y(d.v / d.n), r: big ? 6 : 4.5, fill: big ? C.teal : C.navy, stroke: C.white, 'stroke-width': 2 }); const hit = S(s, 'rect', { x: X(d.k) - W / 14, y: Y(1), width: W / 7, height: H, fill: 'transparent' }); const tl = `${pc(d.v, d.n)} بعد ${d.k ? form(d.k, 'سنة', 'سنتين', 'سنوات', 'سنة', 'سنة') : 'البداية'}`, tb = `${d.v} من ${d.n} ظهرت في هذا العمر أو بعده`; hov(hit, tipHtml(tl, tb)); keys(hit, tl + '، ' + tb); if (big) T(s, X(d.k), Y(d.v / d.n) + (d.k === 7 ? 1.3 : -1.15) * f, `${d.v} من ${d.n}`, { w: 800, s: 1.05 * f, halo: C.white }); T(s, X(d.k), Y(0) + f, d.k ? '+' + d.k : '0', { c: 'var(--mut)' }); });
  T(s, X(3.5), h - .6 * f, 'سنوات منذ أول ظهور', { c: 'var(--mut)' });
}
