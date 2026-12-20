/* board 5, the emirate lens */
import { D } from '../core/data.js';
import { st } from '../core/state.js';
import { $, el, R, S, T, box, arc } from '../core/dom.js';
import { cnt } from '../core/format.js';
import { hov, act } from '../tooltip.js';

export function lens() {
  const s = $('#lens'), [w, h] = box(s), f = R(), X = D.xl, cw = (w - 3.2 * f) / 11, up = h * .5, rm = Math.min(cw * .49, up * .44), q = v => rm * Math.sqrt(v / 434), base = up - .3 * f, x = i => w - 3.2 * f - cw * (i + .5), y0 = h - 1.2 * f, y1 = up + 2.8 * f, Y = v => y0 - (y0 - y1) * v / .6;
  [0, .2, .4, .6].forEach(v => { S(s, 'line', { x1: 0, x2: w - 3.2 * f, y1: Y(v), y2: Y(v), stroke: '#1A4459' }); T(s, w - 2.9 * f, Y(v), Math.round(v * 100) + '%', { at: 'right', c: '#CFD6DB' }); });
  [[0, 7, 26 / 96], [7, 11, 33 / 77]].forEach(([a, b, v], n) => { S(s, 'rect', { x: x(b - 1) - cw / 2 + 4, y: Y(v), width: cw * (b - a) - 8, height: y0 - Y(v), fill: n ? '#269798' : '#3F5361', 'fill-opacity': .45 }); S(s, 'line', { x1: x(a) + cw / 2 - 4, x2: x(b - 1) - cw / 2 + 4, y1: Y(v), y2: Y(v), stroke: '#FFF', 'stroke-width': 2 }); T(s, x(b - 1) - cw / 2 + .6 * f, y0 - f, Math.round(v * 100) + '%', { at: 'right', w: 800, s: 1.9 * f, c: '#FFF' }); });
  T(s, w - 3.6 * f, up + 1.7 * f, 'حصة التقاطع مع الوزارة من أحداث كل سنة، والخط الأبيض متوسط الفترة', { at: 'left', c: '#FFF', w: 600 });
  const P = X.map((r, i) => [x(i), Y(r.x / r.v)]); S(s, 'path', { d: 'M' + P.map(p => p.join(' ')).join('L'), fill: 'none', stroke: '#F7941D', 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
  X.forEach((r, i) => { const on = st.yr === r.y, g = S(s, 'g', {}), cy = rp => base - 2.4 * f - q(rp); if (on) S(g, 'rect', { x: x(i) - cw / 2 + 1, y: 0, width: cw - 2, height: h, rx: 6, fill: '#FFF', 'fill-opacity': .1 });
    S(g, 'circle', { cx: x(i), cy: cy(r.p), r: q(r.p), fill: '#1A4459', stroke: '#9FAAB2' }); S(g, 'circle', { cx: x(i), cy: cy(r.v), r: q(r.v), fill: '#91C1C2' }); S(g, 'circle', { cx: x(i), cy: cy(r.x), r: q(r.x), fill: '#F7941D' });
    T(g, x(i), base - 2.4 * f - 2 * q(r.p) - .8 * f, String(r.p), { c: '#CFD6DB' }); T(g, x(i), base - 1.4 * f, String(r.y), { w: on ? 800 : 600, s: 1.05 * f, c: '#FFF' }); S(g, 'circle', { cx: P[i][0], cy: P[i][1], r: on ? 7 : 5, fill: '#F7941D', stroke: '#0F3144', 'stroke-width': 2 });
    const hit = S(g, 'rect', { x: x(i) - cw / 2, y: 0, width: cw, height: h, fill: 'transparent' }); act(hit, 'سنة ' + r.y, () => { st.yr = r.y; lens(); }); hov(hit, `<b>${r.y}</b>${r.p} منشوراً، ${cnt(r.v)}، تقاطع منها ${r.x}`); });
  const r = X.find(a => a.y === st.yr); $('#yc').replaceChildren(el('p', 'yy', String(r.y)), el('p', 'note', 'الفترة الهجرية ' + (r.h.split('-').length > 1 ? 'من ' + r.h.split('-')[0] + ' إلى ' + r.h.split('-')[1] : r.h)),
    el('dl', '', `<div><dt>منشورات مفحوصة</dt><dd>${r.p}</dd></div><div><dt>أحداث موثقة</dt><dd>${r.v}</dd></div><div><dt>تقاطعات مع الوزارة</dt><dd>${r.x}</dd></div><div><dt>أحداث لكل 100 منشور</dt><dd>${(100 * r.v / r.p).toFixed(1)}</dd></div>`),
    el('p', 'note', '<b>أبرز التصنيفات:</b> ' + r.k), S(el('div'), 'svg', { class: 'yd' }));
  { const d = $('.yd'), [dw, dh] = box(d), p = Math.min(dw, dh) / 2 - 2, q = r.x / r.v, two = [[q, '#F7941D'], [1 - q, '#9FAAB2']].sort((m, n) => n[0] - m[0]), a = 2 * Math.PI * two[0][0]; S(d, 'path', { d: arc(dw / 2, dh / 2, p * .68, p, .02, a - .02), fill: two[0][1] }); S(d, 'path', { d: arc(dw / 2, dh / 2, p * .68, p, a + .02, 2 * Math.PI - .02), fill: two[1][1] }); T(d, dw / 2, dh / 2 - .12 * p, Math.round(100 * r.x / r.v) + '%', { s: Math.max(14, .42 * p), w: 800 }); if (p > 45) T(d, dw / 2, dh / 2 + .26 * p, 'تقاطع', { c: 'var(--mut)' }); }
  if ($('#st').childElementCount) return;
  const us = (t, sub, a) => { const d = el('div', '', `<h2>${t}</h2><p class="note">${sub}</p>`), u = el('div', 'us'); a.forEach(([n, l]) => { const c = el('div', '', `<b>${n}</b> <span>${l}</span><div class="dots">${'<i></i>'.repeat(n)}</div>`); c.style.setProperty('--f', Math.max(n, 26)); u.append(c); }); d.append(u); return d; };
  const of = (t, sub, a) => { const d = el('div', 'of', `<h2>${t}</h2><p class="note">${sub}</p>`), u = el('ul'); a.forEach(([n, l]) => u.append(el('li', '', `<b><span dir="ltr">${n}</span></b><span>${l}</span>`))); d.append(u); return d; };
  $('#st').append(us('استراتيجية الإمارة', 'أُطلقت في 2024، كل مربع وحدة', [[11, 'هدفاً'], [23, 'مؤشراً'], [24, 'مبادرة'], [81, 'مشروعاً']]), us('الخطة التشغيلية', 'في 2024، كل مربع وحدة', [[23, 'إدارة'], [59, 'هدفاً'], [94, 'مبادرة']]),
    of('المرصد الحضري', 'في 2025', [['500', 'مؤشر رئيس أو أكثر'], ['1,300', 'مؤشر فرعي أو أكثر'], ['17', 'قطاعاً تنموياً']]),
    of('مبادرات أخرى', 'من 2021 إلى 2026', [['22', 'مليون ريال لاستراتيجية عمرانية في 30 شهراً'], ['100', 'مستفيد من التوطين بالاستثمار الاجتماعي، ثم 100 عقد'], ['4', 'مبادرات في ملتقى الإمارات 2024، و3 في 2026']]));
}
