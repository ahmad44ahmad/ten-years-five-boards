/* board 1, the decade on one screen: clock, heat, donut, reading */
import { D, YS, TP } from '../core/data.js';
import { st, F, tog } from '../core/state.js';
import { $, el, R, S, T, box, pt, arc } from '../core/dom.js';
import { sum, pc, cnt, pts } from '../core/format.js';
import { hov, act } from '../tooltip.js';
import { open } from '../evidence.js';
import { MO, LEAD } from '../../data/copy.js';

const LCOL = { em: '#269798', br: '#FFFFFF', ce: '#91C1C2', ot: '#6F7E8A', mi: '#FDD589' };
const ramp = n => n === 0 ? ['#1A4459', 1] : n === 1 ? ['#269798', .5] : n === 2 ? ['#269798', .95] : n <= 4 ? ['#91C1C2', 1] : ['#FFFFFF', 1];
function clock() {
  const s = $('#clock'), [w, h] = box(s), P = Math.min(w, h) / 2, cx = w / 2, cy = h / 2, fs = Math.max(13, .95 * R());
  const es = F('mo'), r0 = .19 * P, r1 = .72 * P, dr = (r1 - r0) / 11, tot = MO.map((_, m) => es.filter(e => e.mo === m + 1)), mx = Math.max(1, ...tot.map(a => a.length)), da = Math.PI / 6;
  MO.forEach((name, m) => {
    const a0 = m * da + .012, a1 = (m + 1) * da - .012, am = (a0 + a1) / 2, g = S(s, 'g', st.mo && st.mo !== m + 1 ? { class: 'off' } : {});
    YS.forEach((y, i) => {
      const c = tot[m].filter(e => e.y === y), gone = m === 11 && y === 2026, [col, op] = gone ? ['#0F3144', 1] : ramp(c.length), p = S(g, 'path', { d: arc(cx, cy, r0 + i * dr + .8, r0 + (i + 1) * dr - .8, a0, a1), fill: col, ...(gone ? { stroke: '#6F7E8A', 'stroke-dasharray': '3 3' } : {}), 'fill-opacity': y < st.y0 || y > st.y1 ? .25 : op });
      hov(p, gone ? '<b>ديسمبر 2026</b>خارج مدة السجل' : `<b>${name} ${y}</b>${cnt(c.length)}${sum(c, 'm') ? '، منها ' + pts(sum(c, 'm')) : ''}`);
      p.classList.add('hit'); p.addEventListener('click', () => c.length && open(name + ' ' + y, c));
      const k = sum(c, 'm'); for (let j = 0; j < k; j++) { const [x, yy] = pt(cx, cy, r0 + (i + .5) * dr, am + (j - (k - 1) / 2) * 9 / (r0 + i * dr)); S(g, 'circle', { cx: x, cy: yy, r: Math.max(2.4, dr * .23), fill: '#F7941D', stroke: '#0F3144', 'stroke-width': 1, 'pointer-events': 'none' }); }
    });
    const n = tot[m].length, k = sum(tot[m], 'm'), top = .14 * P, b0 = r1 + 4, bk = b0 + top * k / mx, bn = b0 + top * n / mx;
    const wa = .16; if (n - k) S(g, 'path', { d: arc(cx, cy, bk, bn, am - wa, am + wa), fill: '#CFD6DB' }); if (k) S(g, 'path', { d: arc(cx, cy, b0, bk, am - wa, am + wa), fill: '#F7941D' });
    const big = st.mo ? st.mo === m + 1 : n === mx;
    const [nx, ny] = pt(cx, cy, .945 * P, am);
    T(g, nx, ny, `${name} ${n}`, { s: fs, w: big ? 800 : 400, c: big ? '#FFF' : '#CFD6DB', halo: '#143B50' });
    const hit = S(g, 'path', { d: arc(cx, cy, r1 + 2, P, a0, a1), fill: 'transparent' }); act(hit, name + ' ' + cnt(n), () => tog('mo', m + 1, 0)); hov(hit, `<b>${name}</b>${cnt(n)}${k ? '، منها ' + pts(k) : ''}`);
  });
  const c = F(); T(s, cx, cy - fs * .5, String(c.length), { s: r0 * .78, w: 800, c: '#FFF' }); T(s, cx, cy + r0 * .52, c.length % 100 >= 3 && c.length % 100 <= 10 ? 'أحداث' : 'حدثاً', { s: fs, c: '#CFD6DB' });
}
function heat() {
  const g = $('#heat'), es = F('t'), ey = F('y').filter(e => !st.t || e.t === st.t), my = Math.max(1, ...YS.map(y => ey.filter(e => e.y === y).length)), out = [el('div')];
  YS.forEach(y => { const a = ey.filter(e => e.y === y), b = el('div', 'yb' + (y < st.y0 || y > st.y1 ? ' off' : '')); b.style.height = '100%'; const bar = el('i', '', '<u></u>'); const H = 1.9 * R() * a.length / my; bar.style.height = H + 'px'; bar.firstChild.style.height = H * (a.length ? sum(a, 'm') / a.length : 0) + 'px'; b.append(el('span', '', String(a.length)), bar); out.push(b); });
  out.push(el('div', 'yl', 'المجموع'), el('div'));
  YS.forEach(y => out.push(el('div', 'yl' + (y < st.y0 || y > st.y1 ? ' off' : ''), String(y)))); out.push(el('div'));
  const all = F('t');
  TP.forEach(t => {
    const dim = st.t && st.t !== t ? ' off' : '', row = F('t').filter(e => e.t === t), l = el('button', 'lb' + dim, D.names[t]); act(l, D.names[t], () => tog('t', t, '')); out.push(l);
    YS.forEach(y => { const c = row.filter(e => e.y === y), [col, op] = ramp(c.length), k = sum(c, 'm'), b = el('button', 'c' + (k ? ' m' : '') + (dim || (y < st.y0 || y > st.y1 ? ' off' : '')), c.length || ''); b.style.background = c.length === 1 ? 'rgba(38,151,152,.5)' : c.length === 0 ? '#1A4459' : col; b.style.color = c.length > 2 ? '#0F3144' : '#FFF';
      hov(b, `<b>${D.names[t]}، ${y}</b>${cnt(c.length)}${k ? '، منها ' + pts(k) : ''}`); act(b, D.names[t] + ' ' + y + ' ' + cnt(c.length), () => c.length && open(D.names[t] + ' ' + y, c)); out.push(b); });
    out.push(el('div', 'tt' + dim, String(row.length)));
  });
  g.replaceChildren(...out);
}
function donut() {
  const s = $('#donut'), [w, h] = box(s), P = Math.min(w, h) / 2 - 1, cx = w / 2, cy = h / 2, es = F('l'), ks = Object.keys(LEAD).map(k => [k, es.filter(e => e.l === k)]).filter(a => a[1].length).sort((a, b) => b[1].length - a[1].length), n = es.length || 1; let a = 0;
  ks.forEach(([k, v]) => { const d = Math.min(2 * Math.PI * v.length / n, 2 * Math.PI - .0001), g = S(s, 'g', st.l && st.l !== k ? { class: 'off' } : {}), m = sum(v, 'm');
    const p = S(g, 'path', { d: arc(cx, cy, P * .68, P, a + .015, a + Math.max(d, .04) - .015), fill: LCOL[k] }); if (m) S(g, 'path', { d: arc(cx, cy, P * .55, P * .64, a + .015, a + .015 + Math.max(.02, (d - .03) * m / v.length)), fill: '#F7941D' });
    act(p, LEAD[k] + ' ' + cnt(v.length), () => tog('l', k, '')); hov(p, `<b>${LEAD[k]}</b>${cnt(v.length)}، منها ${pts(m)}`); a += d; });
  const m = sum(F(), 'm'); T(s, cx, cy - .1 * P, String(m), { s: P * .42, w: 800, c: '#F7941D' }); T(s, cx, cy + .24 * P, 'نقطة فارقة', { s: Math.max(13, .85 * R()), c: '#CFD6DB' });
  $('#dleg').replaceChildren(...ks.map(([k, v]) => { const li = el('li', st.l && st.l !== k ? 'off' : ''), b = el('button', '', `<i style="background:${LCOL[k]}"></i><span>${LEAD[k]}</span><span><b>${v.length}</b> منها ${sum(v, 'm')}</span>`); act(b, LEAD[k], () => tog('l', k, '')); li.append(b); return li; }));
}
const top = (es, f) => { const c = {}; es.forEach(e => c[f(e)] = (c[f(e)] || 0) + 1); const r = Object.entries(c).sort((a, b) => b[1] - a[1]); return [...(r[0] || ['', 0]), r.length > 1 && r[0][1] === r[1][1]]; };
function ins() {
  const es = F(), n = es.length, o = []; if (!n) { $('#ins').replaceChildren(el('li', '', 'لا أحداث بهذا الاختيار. امسح الاختيار للعودة.')); return; }
  const [t, tn, tt] = top(es, e => e.t), [m, mn, mt] = top(es, e => e.mo), [y, yn, yt] = top(es, e => e.y), k = sum(es, 'm'), x = sum(es, 'x');
  if (!st.t && !tt) o.push(`أكثر الموضوعات: <b>${D.names[t]}</b>، ${cnt(tn)} (${pc(tn, n)}).`);
  if (!st.mo && !mt) o.push(`أعلى شهر: <b>${MO[m - 1]}</b>، ${cnt(mn)} (${pc(mn, n)}).`);
  if (st.y0 !== st.y1 && !yt) o.push(`أعلى سنة: <b>${y}</b>، ${cnt(yn)}.`);
  if (st.k !== 'm') o.push(`النقاط الفارقة ${pc(k, n)} من المعروض، ومعدل العقد كله ${pc(42, 206)}.`);
  if (st.k !== 'x' && o.length < 4) o.push(`التقت الإمارة بالوزارة في ${pc(x, n)} منها.`);
  $('#ins').replaceChildren(...o.slice(0, 4).map(h => el('li', '', h)));
}

export const decade = () => { heat(); donut(); ins(); clock(); };
