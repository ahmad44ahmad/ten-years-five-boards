/* board 1, the decade on one screen: clock, heat, donut, reading */
import { D, EV, YS, TP } from '../core/data.js';
import { st, F, outY, tog } from '../core/state.js';
import { $, el, R, S, T, box, pt, arc } from '../core/dom.js';
import { C } from '../core/palette.js';
import { sum, pc, cnt, pts, cntPts } from '../core/format.js';
import { hov, act, keys, tipHtml } from '../tooltip.js';
import { open } from '../evidence.js';
import { MO, LEAD } from '../../data/copy.js';

/* the lead's colour; the ministry's light gold is not an identity token and is kept as it was */
const LCOL = { em: C.teal, br: C.white, ce: C.t40, ot: C.b60, mi: '#FDD589' };
/* events in a cell -> [colour, opacity] */
const ramp = n => n === 0 ? [C.navy3, 1] : n === 1 ? [C.teal, .5] : n === 2 ? [C.teal, .95] : n <= 4 ? [C.t40, 1] : [C.white, 1];

function clock() {
  const s = $('#clock'), [w, h] = box(s), P = Math.min(w, h) / 2, cx = w / 2, cy = h / 2, fs = Math.max(13, .95 * R());
  const es = F('mo'), r0 = .19 * P, r1 = .72 * P, dr = (r1 - r0) / 11, tot = MO.map((_, m) => es.filter(e => e.mo === m + 1)), mx = Math.max(1, ...tot.map(a => a.length)), da = Math.PI / 6;
  MO.forEach((name, m) => {
    const a0 = m * da + .012, a1 = (m + 1) * da - .012, am = (a0 + a1) / 2, g = S(s, 'g', st.mo && st.mo !== m + 1 ? { class: 'off' } : {});
    YS.forEach((y, i) => {
      // December 2026 lies after the register's last day
      const c = tot[m].filter(e => e.y === y), gone = m === 11 && y === 2026, [col, op] = gone ? [C.navy, 1] : ramp(c.length), p = S(g, 'path', { d: arc(cx, cy, r0 + i * dr + .8, r0 + (i + 1) * dr - .8, a0, a1), fill: col, ...(gone ? { stroke: C.b60, 'stroke-dasharray': '3 3' } : {}), 'fill-opacity': outY(y) ? .25 : op });
      hov(p, gone ? tipHtml('ديسمبر 2026', 'خارج مدة السجل') : tipHtml(`${name} ${y}`, cntPts(c.length, sum(c, 'm'))));
      p.classList.add('hit'); p.addEventListener('click', () => c.length && open(name + ' ' + y, c));
      if (c.length) keys(p, `${name} ${y}، ${cntPts(c.length, sum(c, 'm'))}`, () => open(name + ' ' + y, c));
      const k = sum(c, 'm'); for (let j = 0; j < k; j++) { const [x, yy] = pt(cx, cy, r0 + (i + .5) * dr, am + (j - (k - 1) / 2) * 9 / (r0 + i * dr)); S(g, 'circle', { cx: x, cy: yy, r: Math.max(2.4, dr * .23), fill: C.or, stroke: C.navy, 'stroke-width': 1, 'pointer-events': 'none' }); }
    });
    // the month's total as a bar outside the rings, its turning points in orange
    const n = tot[m].length, k = sum(tot[m], 'm'), top = .14 * P, b0 = r1 + 4, bk = b0 + top * k / mx, bn = b0 + top * n / mx;
    const wa = .16; if (n - k) S(g, 'path', { d: arc(cx, cy, bk, bn, am - wa, am + wa), fill: C.b20 }); if (k) S(g, 'path', { d: arc(cx, cy, b0, bk, am - wa, am + wa), fill: C.or });
    const big = st.mo ? st.mo === m + 1 : n === mx;
    const [nx, ny] = pt(cx, cy, .945 * P, am);
    T(g, nx, ny, `${name} ${n}`, { s: fs, w: big ? 800 : 400, c: big ? C.white : C.b20, halo: C.navy2 });
    const hit = S(g, 'path', { d: arc(cx, cy, r1 + 2, P, a0, a1), fill: 'transparent' }); act(hit, name + ' ' + cnt(n), () => tog('mo', m + 1, 0)); hov(hit, tipHtml(name, cntPts(n, k)));
  });
  const c = F(); T(s, cx, cy - fs * .5, String(c.length), { s: r0 * .78, w: 800, c: C.white }); T(s, cx, cy + r0 * .52, c.length % 100 >= 3 && c.length % 100 <= 10 ? 'أحداث' : 'حدثاً', { s: fs, c: C.b20 });
}

function heat() {
  const g = $('#heat'), byTopic = F('t'), ey = F('y').filter(e => !st.t || e.t === st.t), my = Math.max(1, ...YS.map(y => ey.filter(e => e.y === y).length)), out = [el('div')];
  // the top row: a bar per year, its turning points in orange
  YS.forEach(y => { const a = ey.filter(e => e.y === y), b = el('div', 'yb' + (outY(y) ? ' off' : '')); b.style.height = '100%'; const bar = el('i', '', '<u></u>'); const H = 1.9 * R() * a.length / my; bar.style.height = H + 'px'; bar.firstChild.style.height = H * (a.length ? sum(a, 'm') / a.length : 0) + 'px'; b.append(el('span', '', String(a.length)), bar); out.push(b); });
  out.push(el('div', 'yl', 'المجموع'), el('div'));
  YS.forEach(y => out.push(el('div', 'yl' + (outY(y) ? ' off' : ''), String(y)))); out.push(el('div'));
  TP.forEach(t => {
    const dim = st.t && st.t !== t ? ' off' : '', row = byTopic.filter(e => e.t === t), l = el('button', 'lb' + dim, D.names[t]); act(l, D.names[t], () => tog('t', t, '')); out.push(l);
    YS.forEach(y => { const c = row.filter(e => e.y === y), [col] = ramp(c.length), k = sum(c, 'm'), b = el('button', 'c' + (k ? ' m' : '') + (dim || (outY(y) ? ' off' : '')), c.length || ''); b.style.background = c.length === 1 ? C.teal50 : col; b.style.color = c.length > 2 ? C.navy : C.white;
      hov(b, tipHtml(`${D.names[t]}، ${y}`, cntPts(c.length, k))); act(b, D.names[t] + ' ' + y + ' ' + cnt(c.length), () => c.length && open(D.names[t] + ' ' + y, c)); out.push(b); });
    out.push(el('div', 'tt' + dim, String(row.length)));
  });
  g.replaceChildren(...out);
}

function donut() {
  const s = $('#donut'), [w, h] = box(s), P = Math.min(w, h) / 2 - 1, cx = w / 2, cy = h / 2, es = F('l'), ks = Object.keys(LEAD).map(k => [k, es.filter(e => e.l === k)]).filter(a => a[1].length).sort((a, b) => b[1].length - a[1].length), n = es.length || 1; let a = 0;
  ks.forEach(([k, v]) => { const d = Math.min(2 * Math.PI * v.length / n, 2 * Math.PI - .0001), g = S(s, 'g', st.l && st.l !== k ? { class: 'off' } : {}), m = sum(v, 'm');
    const p = S(g, 'path', { d: arc(cx, cy, P * .68, P, a + .015, a + Math.max(d, .04) - .015), fill: LCOL[k] }); if (m) S(g, 'path', { d: arc(cx, cy, P * .55, P * .64, a + .015, a + .015 + Math.max(.02, (d - .03) * m / v.length)), fill: C.or });
    act(p, LEAD[k] + ' ' + cnt(v.length), () => tog('l', k, '')); hov(p, tipHtml(LEAD[k], `${cnt(v.length)}، منها ${pts(m)}`)); a += d; });
  const m = sum(F(), 'm'); T(s, cx, cy - .1 * P, String(m), { s: P * .42, w: 800, c: C.or }); T(s, cx, cy + .24 * P, 'نقطة فارقة', { s: Math.max(13, .85 * R()), c: C.b20 });
  $('#dleg').replaceChildren(...ks.map(([k, v]) => { const li = el('li', st.l && st.l !== k ? 'off' : ''), b = el('button', '', `<i style="background:${LCOL[k]}"></i><span>${LEAD[k]}</span><span><b>${v.length}</b> منها ${sum(v, 'm')}</span>`); act(b, LEAD[k], () => tog('l', k, '')); li.append(b); return li; }));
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
