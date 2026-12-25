/* board 4, programme cohorts: lanes, cohort matrix, survival */
import { D, BY, YS } from '../core/data.js';
import { st } from '../core/state.js';
import { $, el, R, S, T, box, narrow } from '../core/dom.js';
import { C } from '../core/palette.js';
import { sum, ltr, form, cnt, cntPts } from '../core/format.js';
import { hov, hint, act, tipHtml } from '../tooltip.js';
import { open } from '../evidence.js';
import { COHORT } from '../../data/copy.js';

/* the tracked programmes, each with its events by year; oldest cohort first, then the longest-lived */
export const TH = D.th.map(t => { const c = {}; t.ids.forEach(i => { const e = BY.get(i); (c[e.y] ||= []).push(e); }); return { ...t, c }; }).sort((a, b) => a.a - b.a || b.z - a.z || Object.keys(b.c).length - Object.keys(a.c).length);
const CO = [...new Set(TH.map(t => t.a))];
/* the events of several programmes, each once: some belong to two */
const once = es => [...new Set(es)];
let lanes = null;
export function cohort() {
  const g = $('#ln'), pos = y => 100 * y / 11 + .75;
  // the lanes are built once; a change of order only slides them (a CSS transition)
  if (!lanes) {
    const hd = el('div', 'r hd', '<span></span><span></span>'), tk = el('div', 'tk'); hd.append(tk); g.append(hd); lanes = [];
    YS.forEach((y, i) => { const n = el('span'); n.style.insetInlineStart = 100 * i / 11 + '%'; tk.append(n); lanes.push({ hd: n, i }); });
    let last = 0;
    TH.forEach(t => { const r = el('div', 'r' + (t.a !== last ? ' g' : '') + (t.z < 2025 ? ' out' : ''), `<span class="co">${t.a !== last ? t.a : ''}</span>`), nm = el('button', 'nm', t.n), k = el('div', 'tk'); last = t.a; act(nm, t.n, () => open(t.n, t.ids.map(i => BY.get(i))));
      // a link between each two appearances, from the middle of one to the middle of the next; dotted when they are three years apart or more
      const ys = Object.keys(t.c).map(Number); ys.slice(1).forEach((y, i) => { const gap = y - ys[i], u = el('u', gap > 2 ? 'far' : ''); u.style.width = 100 * gap / 11 + '%'; k.append(u); lanes.push({ n: u, y: ys[i], a: t.a, o: 4 }); });
      ys.forEach(y => { const v = t.c[y], b = el('b', sum(v, 'm') ? 'm' : '', String(v.length)); hov(b, tipHtml(`${t.n}، ${y}`, cntPts(v.length, sum(v, 'm')))); act(b, t.n + ' ' + y, () => open(t.n + ' ' + y, v)); k.append(b); lanes.push({ n: b, y, a: t.a, o: 0 }); });
      r.append(nm, k); g.append(r); });
  }
  lanes.forEach(l => { if (l.hd) l.hd.innerHTML = st.age ? (l.i ? ltr('+' + l.i) : 'البداية') : 2016 + l.i; else l.n.style.insetInlineStart = pos(st.age ? l.y - l.a : l.y - 2016) + l.o + '%'; });
  const o = [el('div', 'lb note', 'الفوج'), ...YS.map((_, i) => el('div', 'note', i ? '+' + i : narrow() ? '0' : 'البداية'))];
  o.slice(2).forEach(n => n.dir = 'ltr');
  CO.forEach(c => { const v = TH.filter(t => t.a === c), l = el('button', 'lb', `<span><b>${c}</b> ${form(v.length, 'برنامج', 'برنامجان', 'برامج', 'برنامجاً', 'برنامج')}</span>`); act(l, COHORT.name(c, v.length), () => open('فوج ' + c, once(v.flatMap(t => t.ids)).map(i => BY.get(i)))); o.push(l);
    // a cell opens the events that the cohort's programmes had in that year. The number in it counts the programmes
    YS.forEach((_, k) => {
      const y = c + k, n = v.filter(t => t.c[y]).length, b = el(n ? 'button' : 'div'); o.push(b); if (y > 2026) return;
      const q = n / v.length, who = COHORT.cell(c, y), says = COHORT.seen(n, v.length), es = once(v.flatMap(t => t.c[y] || []));
      b.textContent = n || ''; b.style.backgroundColor = !n ? C.line : q <= .4 ? C.t20 : q < .7 ? C.t40 : q < 1 ? C.teal : C.navy; b.style.color = q < .7 ? C.navy : C.white;
      if (!n) return hov(b, tipHtml(who, says));
      hint(b, tipHtml(who, `${says}، ${cnt(es.length)}`)); act(b, `${who}، ${says}، ${cnt(es.length)}`, () => open(`${who}، ${says}`, es));
    });
  });
  $('#co').replaceChildren(...o);
  // the curve: of the 13 programmes that began by 2019, those seen k years on. Two lines by two definitions, both written in the card: solid,
  // seen at that age or after it, or in 2025 or 2026 (the cohort of 2019 comes to the age of seven only in 2026); dotted, seen at that very age
  const s = $('#surv'), [w, h] = box(s), f = R(), pr = 3.2 * f, pb = 2.9 * f, W = w - pr - 1.5 * f, H = h - pb - 1.4 * f, X = k => w - pr - W * k / 7, Y = v => 1.2 * f + H * (1 - v);
  [0, .5, 1].forEach(v => { S(s, 'line', { x1: X(0), x2: X(7), y1: Y(v), y2: Y(v), stroke: C.b20 }); T(s, w - 2.7 * f, Y(v), 100 * v + '%', { at: 'right', c: 'var(--mut)' }); });
  const old = TH.filter(t => t.a <= 2019), n = old.length, q = YS.slice(0, 8).map((_, k) => { const on = old.filter(t => t.z - t.a >= k || t.z >= 2025); return { k, on, v: on.length, o: old.filter(t => t.c[t.a + k]).length }; }), line = f => q.map(d => `${X(d.k)} ${Y(d[f] / n)}`).join('L'), p = line('v');
  S(s, 'path', { d: `M${X(0)} ${Y(0)}L${p}L${X(7)} ${Y(0)}Z`, fill: C.t20, 'fill-opacity': .6 });
  S(s, 'path', { class: 'exact', d: 'M' + line('o'), fill: 'none', stroke: C.b80, 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': '.1 6' });
  S(s, 'path', { class: 'counted', d: 'M' + p, fill: 'none', stroke: C.navy, 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
  q.forEach(({ k, on, v, o }) => {
    const big = [5, 7].includes(k), x = X(k), y = Y(v / n); S(s, 'circle', { cx: x, cy: y, r: big ? 6 : 4.5, fill: big ? C.teal : C.navy, stroke: C.white, 'stroke-width': 2 });
    // the whole height of an age is one target: it opens every event of the programmes counted there
    const hit = S(s, 'rect', { x: x - W / 14, y: Y(1), width: W / 7, height: H, fill: 'transparent' }), tl = COHORT.share(v, n, k), tb = COHORT.says(v, n, o, k); hint(hit, tipHtml(tl, tb)); act(hit, tl + '، ' + tb, () => open(COHORT.list(v, n, o, k), once(on.flatMap(t => t.ids)).map(i => BY.get(i))));
    if (big) T(s, x, y + (k === 7 ? -1.15 : 1.35) * f, `${v} من ${n}`, { w: 800, s: 1.05 * f, halo: C.white });
    if (k === 7) T(s, x, Y(o / n) + 1.2 * f, `${o} من ${n}`, { c: C.b80, halo: C.white });
    T(s, x, Y(0) + f, k ? '+' + k : '0', { c: 'var(--mut)' });
  });
  T(s, X(3.5), h - .6 * f, 'سنوات منذ أول ظهور', { c: 'var(--mut)' });
}
