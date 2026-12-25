/* board 1, the decade on one screen: clock, heat, donut, reading */
import { D, EV, YS, TP } from '../core/data.js';
import { st, F, outY, allYears, tog } from '../core/state.js';
import { $, el, R, S, T, box, pt, arc, narrow } from '../core/dom.js';
import { C } from '../core/palette.js';
import { sum, pc, cnt, pts, cntPts } from '../core/format.js';
import { hov, act, keys, tipHtml } from '../tooltip.js';
import { open } from '../evidence.js';
import { MO, LEAD, MONTH } from '../../data/copy.js';

/* the lead's colour; the ministry's is the identity's yellow at 40%: the full yellow cannot be told from the orange beside it */
const LCOL = { em: C.teal, br: C.white, ce: C.t40, ot: C.b60, mi: C.y40 };
/* "of which k", with the share where it says something: not under ten events, nor where the filter leaves only turning points */
const share = (k, n) => n < 10 || st.k === 'm' ? '' : pc(k, n);
/* events in a cell -> [colour, opacity] */
const ramp = n => n === 0 ? [C.navy3, 1] : n === 1 ? [C.teal, .5] : n === 2 ? [C.teal, .95] : n <= 4 ? [C.t40, 1] : [C.white, 1];

function clock() {
  const s = $('#clock'), [w, h] = box(s), P = Math.min(w, h) / 2, cx = w / 2, cy = h / 2, slim = narrow(), fs = slim ? 13 : Math.max(13, .95 * R());
  const es = F('mo'), r0 = .19 * P, r1 = .72 * P, dr = (r1 - r0) / 11, tot = MO.map((_, m) => es.filter(e => e.mo === m + 1)),
    // while the years play, the months' bars keep the whole decade's scale, so they only grow
    all = st.grow ? F('mo', 'y') : es, mx = Math.max(1, ...MO.map((_, m) => all.filter(e => e.mo === m + 1).length)), da = Math.PI / 6,
    // the average month, a dotted ring on the scale of the bars; not while the years play, when it would jump with every step
    top = .14 * P, b0 = r1 + 4, mean = !st.run && es.length / 12, dec = tot[11], rest = es.filter(e => e.mo !== 12), decShare = share(sum(dec, 'm'), dec.length);
  /* a month in full: its events, the average beside them, and for December, which holds a fifth of the decade, the other months' share */
  const detail = (m, n, k) => cntPts(n, k) + (m === 11 && k && decShare ? ` (${decShare})` : '') + '.' + (m === 11 && share(1, rest.length) ? MONTH.rest(sum(rest, 'm'), rest.length) : '') + (mean ? MONTH.mean(mean.toFixed(1)) : '') + (m === 11 && !outY(2026) ? MONTH.partial : '');
  MO.forEach((name, m) => {
    const a0 = m * da + .012, a1 = (m + 1) * da - .012, am = (a0 + a1) / 2, g = S(s, 'g', st.mo && st.mo !== m + 1 ? { class: 'off' } : {});
    YS.forEach((y, i) => {
      const c = tot[m].filter(e => e.y === y), [col, op] = ramp(c.length), p = S(g, 'path', { d: arc(cx, cy, r0 + i * dr + .8, r0 + (i + 1) * dr - .8, a0, a1), fill: col, 'fill-opacity': outY(y) ? .25 : op });
      hov(p, tipHtml(`${name} ${y}`, cntPts(c.length, sum(c, 'm'))));
      if (st.run && y === st.y1) p.classList.add('ring');
      p.classList.add('hit'); p.addEventListener('click', () => c.length && open(name + ' ' + y, c));
      if (c.length) keys(p, `${name} ${y}، ${cntPts(c.length, sum(c, 'm'))}`, () => open(name + ' ' + y, c));
      const k = sum(c, 'm'); for (let j = 0; j < k; j++) { const [x, yy] = pt(cx, cy, r0 + (i + .5) * dr, am + (j - (k - 1) / 2) * 9 / (r0 + i * dr)); S(g, 'circle', { cx: x, cy: yy, r: Math.max(2.4, dr * .23), fill: C.or, stroke: C.navy, 'stroke-width': 1, 'pointer-events': 'none' }); }
    });
    // the month's total as a bar outside the rings, its turning points in orange
    const n = tot[m].length, k = sum(tot[m], 'm'), bk = b0 + top * k / mx, bn = b0 + top * n / mx;
    const wa = .16; if (n - k) S(g, 'path', { d: arc(cx, cy, bk, bn, am - wa, am + wa), fill: C.b20 }); if (k) S(g, 'path', { d: arc(cx, cy, b0, bk, am - wa, am + wa), fill: C.or });
    const big = st.mo ? st.mo === m + 1 : n > 0 && n === Math.max(...tot.map(a => a.length));
    const [nx, ny] = pt(cx, cy, .945 * P, am);
    const word = (y, t) => T(g, nx, y, t, { s: fs, w: big ? 800 : 400, c: big ? C.white : C.b20, halo: C.navy2 });
    // on a phone the months at the sides take two lines, so they stay inside the card
    if (slim && Math.abs(Math.sin(am)) > .5) { word(ny - .6 * fs, name); word(ny + .6 * fs, String(n)); } else word(ny, `${name} ${n}`);
    const hit = S(g, 'path', { d: arc(cx, cy, slim ? r0 : r1 + 2, P, a0, a1), fill: 'transparent' }); /* a ring is thinner than a finger: on a phone the whole month is one target */ act(hit, name + ' ' + cnt(n), () => tog('mo', m + 1, 0)); hov(hit, tipHtml(name, detail(m, n, k)));
  });
  if (mean) S(s, 'circle', { class: 'mean', cx, cy, r: b0 + top * mean / mx, fill: 'none', stroke: C.white, 'stroke-width': 1.6, 'stroke-dasharray': '.1 4.5', 'stroke-linecap': 'round', 'pointer-events': 'none' });
  if (st.grow && !allYears()) T(s, w, (slim ? 1.1 : 1.6) * fs, 'حتى ' + st.y1, { s: (slim ? 1.5 : 1.9) * fs, w: 800, at: 'left', c: C.white });
  const c = F(); T(s, cx, cy - fs * .5, String(c.length), { s: r0 * .78, w: 800, c: C.white }); T(s, cx, cy + r0 * .52, c.length % 100 >= 3 && c.length % 100 <= 10 ? 'أحداث' : 'حدثاً', { s: fs, c: C.b20 });
}

/* the topics by their events over the whole decade: an order of its own, so that no row jumps under a filter or while the years play */
const ROWS = [...TP].sort((a, b) => EV.filter(e => e.t === b).length - EV.filter(e => e.t === a).length);
function heat() {
  const g = $('#heat'), byTopic = F('t'), ey = F('y').filter(e => !st.t || e.t === st.t), my = Math.max(1, ...YS.map(y => ey.filter(e => e.y === y).length)), slim = narrow(), out = slim ? [] : [el('div')],
    // the bar behind a topic's total; while the years play it keeps the whole decade's scale, as the clock's bars do
    scale = st.grow ? F('t', 'y') : byTopic, mt = Math.max(1, ...TP.map(t => scale.filter(e => e.t === t).length));
  // the top row: a bar per year, its turning points in orange
  YS.forEach(y => { const a = ey.filter(e => e.y === y), b = el('div', 'yb' + (outY(y) ? ' off' : '')); b.style.height = '100%'; const bar = el('i', '', '<u></u>'); const H = 1.9 * R() * a.length / my; bar.style.height = H + 'px'; bar.firstChild.style.height = H * (a.length ? sum(a, 'm') / a.length : 0) + 'px'; b.append(el('span', '', String(a.length)), bar); out.push(b); });
  if (!slim) out.push(el('div', 'yl', 'المجموع'), el('div'));
  YS.forEach(y => out.push(el('div', 'yl' + (outY(y) ? ' off' : ''), String(y)))); if (!slim) out.push(el('div'));
  // on a phone a topic is two rows: its name and total, then its eleven years across the full width
  const at = (n, row, col) => { if (slim) { n.style.gridRow = row; n.style.gridColumn = col; } return n; };
  ROWS.forEach((t, i) => {
    const dim = st.t && st.t !== t ? ' off' : '', row = byTopic.filter(e => e.t === t), l = el('button', 'lb' + dim, D.names[t]); act(l, D.names[t], () => tog('t', t, '')); out.push(at(l, 3 + 2 * i, '1 / span 9'));
    YS.forEach((y, j) => { const c = row.filter(e => e.y === y), [col] = ramp(c.length), k = sum(c, 'm'), b = el('button', 'c' + (k ? ' m' : '') + (dim || (outY(y) ? ' off' : '')), c.length || ''); b.style.background = c.length === 1 ? C.teal50 : col; b.style.color = c.length > 2 ? C.navy : C.white;
      hov(b, tipHtml(`${D.names[t]}، ${y}`, cntPts(c.length, k))); act(b, D.names[t] + ' ' + y + ' ' + cnt(c.length), () => c.length && open(D.names[t] + ' ' + y, c)); out.push(at(b, 4 + 2 * i, String(j + 1))); });
    const all = el('div', 'tt' + dim, String(row.length)); all.style.setProperty('--w', (100 * row.length / mt).toFixed(1) + '%'); out.push(at(all, 3 + 2 * i, '10 / span 2'));
  });
  g.replaceChildren(...out);
}

function donut() {
  const s = $('#donut'), [w, h] = box(s), P = Math.min(w, h) / 2 - 1, cx = w / 2, cy = h / 2, es = F('l'), ks = Object.keys(LEAD).map(k => [k, es.filter(e => e.l === k)]).filter(a => a[1].length).sort((a, b) => b[1].length - a[1].length), n = es.length || 1; let a = 0;
  ks.forEach(([k, v]) => { const d = Math.min(2 * Math.PI * v.length / n, 2 * Math.PI - .0001), g = S(s, 'g', st.l && st.l !== k ? { class: 'off' } : {}), m = sum(v, 'm');
    const p = S(g, 'path', { d: arc(cx, cy, P * .68, P, a + .015, a + Math.max(d, .04) - .015), fill: LCOL[k] }); if (m) S(g, 'path', { d: arc(cx, cy, P * .55, P * .64, a + .015, a + .015 + Math.max(.02, (d - .03) * m / v.length)), fill: C.or });
    act(p, LEAD[k] + ' ' + cnt(v.length), () => tog('l', k, '')); hov(p, tipHtml(LEAD[k], `${cnt(v.length)}، منها ${pts(m)}`)); a += d; });
  const m = sum(F(), 'm'); T(s, cx, cy - .1 * P, String(m), { s: P * .42, w: 800, c: C.or }); T(s, cx, cy + .24 * P, 'نقطة فارقة', { s: Math.max(13, .85 * R()), c: C.b20 });
  $('#dleg').replaceChildren(...ks.map(([k, v]) => { const li = el('li', st.l && st.l !== k ? 'off' : ''), b = el('button', '', `<i style="background:${LCOL[k]}"></i><span>${LEAD[k]}</span><span><b>${v.length}</b> منها ${sum(v, 'm')}${share(1, v.length) && ` (${share(sum(v, 'm'), v.length)})`}</span>`); act(b, LEAD[k], () => tog('l', k, '')); li.append(b); return li; }));
}

/* the most frequent value of f over es: [value, count, tied with the runner-up] */
const top = (es, f) => { const c = {}; es.forEach(e => c[f(e)] = (c[f(e)] || 0) + 1); const r = Object.entries(c).sort((a, b) => b[1] - a[1]); return [...(r[0] || ['', 0]), r.length > 1 && r[0][1] === r[1][1]]; };
function ins() {
  const es = F(), n = es.length, o = []; if (!n) { $('#ins').replaceChildren(el('li', '', 'لا أحداث بهذا الاختيار. امسح الاختيار للعودة.')); return; }
  const [t, tn, tt] = top(es, e => e.t), [m, mn, mt] = top(es, e => e.mo), [y, yn, yt] = top(es, e => e.y), k = sum(es, 'm'), x = sum(es, 'x');
  if (!st.t && !tt) o.push(`أكثر الموضوعات: <b>${D.names[t]}</b>، ${cnt(tn)} (${pc(tn, n)}).`);
  if (!st.mo && !mt) o.push(`أعلى شهر: <b>${MO[m - 1]}</b>، ${cnt(mn)} (${pc(mn, n)}).`);
  if (st.y0 !== st.y1 && !yt) o.push(`أعلى سنة: <b>${y}</b>، ${cnt(yn)}.`);
  if (st.k !== 'm') o.push(`النقاط الفارقة ${pc(k, n)} من المعروض، ومعدل العقد كله ${pc(sum(EV, 'm'), EV.length)}.`);
  if (st.k !== 'x' && o.length < 4) o.push(`التقت الإمارة بالوزارة في ${pc(x, n)} منها.`);
  $('#ins').replaceChildren(...o.slice(0, 4).map(h => el('li', '', h)));
}

export const decade = () => { heat(); donut(); ins(); clock(); };
