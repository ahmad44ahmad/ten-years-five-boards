// The figures the boards must show, for every check that reads them. Three things, kept apart on purpose:
//   TALLY, XL, REF   typed by hand from the approved register: a slip in src/data/events.json does not pass unseen
//   expected()       computed here, in Node, from events.json; nothing is imported from the page's own scripts
//   READ             read off the page by name, never by position; the same for the laptop stage and the phone view
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA = join(fileURLToPath(new URL('../..', import.meta.url)), 'src', 'data', 'events.json');
export const load = () => JSON.parse(readFileSync(DATA, 'utf8'));

/* the approved list of 2026-12-22: 242 events, by year, topic, lead, place, turning point, meeting and centre */
export const TALLY = {
  y: { 2016: 8, 2017: 11, 2018: 12, 2019: 24, 2020: 25, 2021: 16, 2022: 26, 2023: 27, 2024: 26, 2025: 33, 2026: 34 },
  t: { n: 51, c: 47, d: 28, g: 26, b: 24, o: 19, e: 16, s: 16, f: 15 },
  l: { em: 119, br: 49, ot: 38, ce: 25, mi: 11 },
  p: { mk: 9, hj: 7, ba: 7, ql: 7, bj: 6, qu: 6, aq: 6, md: 4, bh: 3, gz: 1, '': 186 },
  m: { 1: 54, 0: 188 }, x: { 1: 64, 0: 178 }, c: { 1: 47, 0: 195 },
};
/* board 5, a count of its own: posts examined, events, events shared with the ministry */
export const XL = {
  2016: [110, 12, 5], 2017: [163, 15, 4], 2018: [184, 14, 3], 2019: [253, 12, 2], 2020: [380, 13, 5], 2021: [235, 15, 3],
  2022: [428, 15, 4], 2023: [434, 16, 8], 2024: [430, 17, 9], 2025: [405, 21, 8], 2026: [376, 23, 8],
};
/* what each board's headline numbers must read at the opening */
export const REF = { 1: '242,54,64,47', 2: '242,54,64,47', 3: '242,54,64,47', 4: '21,13,8', 5: '3,398,173,59' };

/* where events.json parts from the totals typed above; an empty list is the good answer */
export function drift(D) {
  const out = [];
  for (const [k, want] of Object.entries(TALLY)) {
    const is = {}; D.ev.forEach(e => { is[e[k]] = (is[e[k]] || 0) + 1; });
    for (const v of new Set([...Object.keys(is), ...Object.keys(want)])) if (is[v] !== want[v]) out.push(`${k}=${v} counts ${is[v]}, not ${want[v]}`);
  }
  for (const y of new Set([...Object.keys(XL), ...D.xl.map(r => String(r.y))])) { const r = D.xl.find(a => String(a.y) === y), is = r && [r.p, r.v, r.x].join(), want = XL[y]?.join(); if (is !== want) out.push(`board 5, ${y}: ${is}, not ${want}`); }
  return out;
}

/* the topics by their events over the whole decade, largest first; of two alike, the one the topic list names first */
export const topicOrder = D => Object.keys(D.names).map(t => [D.names[t], D.ev.filter(e => e.t === t).length, 'cnbdsgeof'.indexOf(t)]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(a => a[0]);

const YEARS = Array.from({ length: 11 }, (_, i) => 2016 + i), n = a => a.length, m = a => a.filter(e => e.m).length, pct = (a, b) => Math.round(100 * a / b);
/* the most frequent value, or null when two share the first place (the page then says nothing) */
const top = (ev, k) => { const c = {}; ev.forEach(e => { c[e[k]] = (c[e[k]] || 0) + 1; }); const r = Object.entries(c).sort((a, b) => b[1] - a[1]); return r[1] && r[0][1] === r[1][1] ? null : r[0]; };

/* names the page gives the groups; copy = src/data/copy.js, which is data, not drawing */
export function expected(D, copy) {
  const EV = D.ev.filter(e => e.t), BY = new Map(D.ev.map(e => [e.i, e])), { LEAD, CROSS, ROLE, PL, MO } = copy;
  const group = (names, k) => Object.fromEntries(Object.entries(names).map(([v, name]) => [name, EV.filter(e => String(e[k]) === v)]).filter(a => a[1].length));
  const map = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)]));
  const byYear = ev => YEARS.map(y => n(ev.filter(e => e.y === y))), rates = g => map(g, v => [pct(m(v), n(v)), m(v), n(v)]);
  const place = Object.fromEntries(Object.keys(PL).map(k => [k === 'ba' ? 'رغدان' : PL[k][0], EV.filter(e => e.p === k)]));
  const TH = D.th.map(t => { const ev = t.ids.map(i => BY.get(i)), c = {}; ev.forEach(e => { c[e.y] = (c[e.y] || 0) + 1; }); return { ...t, c }; });
  const first = [...new Set(TH.map(t => t.a))], old = TH.filter(t => t.a <= 2019);
  const T = top(EV, 't'), M = top(EV, 'mo'), Y = top(EV, 'y'), kpi = [n(EV), m(EV), n(EV.filter(e => e.x)), n(EV.filter(e => e.c))];
  return {
    lens: { x: rates(group(CROSS, 'x')), r: rates(group(ROLE, 'r')) }, // board 2 under its two other lenses
    1: {
      kpi,
      heat: map(group(D.names, 't'), v => [...byYear(v), n(v)]),
      years: byYear(EV),
      months: Object.fromEntries(MO.map((name, i) => [name, n(EV.filter(e => e.mo === i + 1))])),
      lead: map(group(LEAD, 'l'), v => [n(v), m(v), ...(n(v) < 10 ? [] : [pct(m(v), n(v))])]),
      says: [T && [T[1], pct(T[1], n(EV))], M && [M[1], pct(M[1], n(EV))], Y && [+Y[0], Y[1]], [pct(m(EV), n(EV)), pct(m(EV), n(EV))]].filter(Boolean).slice(0, 4),
    },
    2: { kpi, rates: rates(group(LEAD, 'l')) },
    3: { kpi, places: map(place, v => [...byYear(v), n(v)]), named: [n(EV.filter(e => e.p)), n(EV)], dots: [n(EV.filter(e => e.p)), n(EV)] },
    4: {
      kpi: [n(TH), n(TH.filter(t => t.z >= 2025)), n(TH.filter(t => t.z < 2025))],
      lanes: Object.fromEntries(TH.map(t => [t.n, t.c])),
      matrix: Object.fromEntries(first.map(c => { const v = TH.filter(t => t.a === c); return [c, YEARS.map((_, k) => c + k > 2026 ? 0 : n(v.filter(t => t.c[c + k])))]; })),
      curve: Array.from({ length: 8 }, (_, k) => [n(old.filter(t => t.z - t.a >= k)), n(old)]),
    },
    5: { kpi: ['p', 'v', 'x'].map(k => D.xl.reduce((s, r) => s + r[k], 0)), posts: Object.fromEntries(D.xl.map(r => [r.y, r.p])), card: (r => [r.p, r.v, r.x, (100 * r.v / r.p).toFixed(1)].map(Number))(D.xl.find(r => r.y === 2024)) },
  };
}

/* runs inside the page: the figures of the board on screen, in the shape of expected() */
export const READ = () => {
  const b = +document.body.dataset.b + 1, all = q => [...document.querySelectorAll(q)], txt = x => x.textContent.trim();
  const nums = s => (s.replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(\.\d+)?/g) || []).map(Number);
  const num = s => /حدث واحد/.test(s) ? 1 : /حدثان/.test(s) ? 2 : nums(s)[0] ?? 0;
  /* a grid whose rows are a label, eleven cells and perhaps a total */
  const rows = (q, len) => { const k = [...document.querySelector(q).children], o = {}; k.forEach((x, i) => { if (x.matches('button.lb')) o[txt(x)] = k.slice(i + 1, i + 1 + len).map(c => +txt(c) || 0); }); return o; };
  const kpi = all('.kpi b').map(x => nums(txt(x))[0]);
  if (b === 1) return { kpi, heat: rows('#heat', 12), years: all('#heat .yb span').map(x => +txt(x)),
    months: Object.fromEntries(all('#clock [fill="transparent"]').map(x => x.getAttribute('aria-label')).map(s => [s.split(' ')[0], num(s)])),
    lead: Object.fromEntries(all('#dleg li').map(x => [txt(x.querySelector('span')), nums(txt(x.querySelector('span:last-child')))])), says: all('#ins li').map(x => nums(txt(x))) };
  if (b === 2) return { kpi, rates: Object.fromEntries(all('#rate button').map(x => [txt(x.querySelector('.n span')), [...nums(txt(x.querySelector('b'))), ...nums(txt(x.querySelector('.note')))]])) };
  if (b === 3) return { kpi, places: rows('#pm', 12), named: nums(txt(document.querySelector('#wh'))), dots: [all('#wf i.f').length, all('#wf i').length] };
  if (b === 4) { const lanes = {}; all('#ln .r:not(.hd)').forEach(r => { const o = lanes[txt(r.querySelector('.nm'))] = {}; r.querySelectorAll('.tk b').forEach(c => { o[c.getAttribute('aria-label').slice(-4)] = +txt(c); }); });
    return { kpi, lanes, matrix: Object.fromEntries(Object.entries(rows('#co', 11)).map(([k, v]) => [k.slice(0, 4), v])), curve: all('#surv [fill="transparent"]').map(x => nums(x.getAttribute('aria-label').split('، ')[1]).slice(0, 2)) }; }
  return { kpi, posts: Object.fromEntries(all('#lens > g').map(g => [...g.querySelectorAll('text')].map(txt)).filter(a => a.length === 2).map(([p, y]) => [y, +p])), card: all('#yc dd').map(x => +txt(x)) };
};

/* runs inside the page: board 1's topics from the top down, and the average month as the ring draws it, measured against December's bar */
export const ORDER = () => [...document.querySelectorAll('#heat button.lb')].map(n => [n.getBoundingClientRect().top, n.textContent]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
export const MEAN = () => { const ring = document.querySelector('#clock .mean'); if (!ring) return null; const arcs = f => [...document.querySelector(`#clock > g:nth-of-type(12) > path[fill="${f}"]:not([fill-opacity])`).getAttribute('d').matchAll(/A([\d.]+)/g)].map(m => +m[1]), foot = arcs('#F7941D')[1], head = arcs('#CFD6DB')[0]; return +((+ring.getAttribute('r') - foot) / (head - foot)).toFixed(3); };

/* runs inside the page: the pressed buttons whose words are too faint on what lies behind them (WCAG AA asks for 4.5) */
export const FAINT = () => {
  const rgb = s => s.match(/[\d.]+/g).map(Number), lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const behind = n => { for (let q = n; q; q = q.parentElement) { const c = rgb(getComputedStyle(q).backgroundColor); if (c.length < 4 || c[3] === 1) return c.slice(0, 3); if (c[3] > 0) return null; } return [255, 255, 255]; };
  return [...document.querySelectorAll('button[aria-pressed=true]')].filter(n => n.getClientRects().length && getComputedStyle(n).visibility !== 'hidden').map(n => {
    const back = behind(n), a = back && lum(back), b = lum(rgb(getComputedStyle(n).color).slice(0, 3)), k = back ? (Math.max(a, b) + .05) / (Math.min(a, b) + .05) : 0; return [n.textContent.trim(), k]; }).filter(x => x[1] < 4.5).map(([t, k]) => `${t} ${k.toFixed(2)}`);
};

/* runs in the page before its own scripts, wherever a check presses "copy the link" on the built page: these leave the
   machine's clipboard alone (check-clipboard.mjs is the one that uses it). mode: 'api' when the newer way works; 'hand' when it
   is refused, as in the Google Sites embed; 'none' when both fail */
export const CLIPBOARD = mode => {
  window.__copied = [];
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { if (mode !== 'api') throw new DOMException('refused', 'NotAllowedError'); window.__copied.push('api ' + t); } } });
  document.execCommand = c => { const a = document.activeElement; if (c !== 'copy' || mode === 'none') return false; window.__copied.push('hand ' + String(a.value).slice(a.selectionStart, a.selectionEnd)); return true; };
};
export const PUBLISHED = 'https://ahmad44ahmad.github.io/ten-years-five-boards/', SAID = { done: 'نُسخ رابط العرض', failed: 'تعذّر نسخ الرابط' };
/* the four headline numbers of a selection, from the data: { t, mo, l, k, y: [from, to] } */
export const headline = ({ y = [2016, 2026], k, ...own } = {}) => { const ev = load().ev.filter(e => e.t && e.y >= y[0] && e.y <= y[1] && (!k || e[k]) && Object.entries(own).every(([f, v]) => e[f] === v)); return [ev.length, ...['m', 'x', 'c'].map(f => ev.filter(e => e[f]).length)].join(); };

/* the parts that differ, each with both readings; a part the page no longer shows differs too. The order of the groups does
   not count: compare.mjs still sees it */
export function differ(is, want) {
  const canon = v => JSON.stringify(v, (_, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort((a, b) => a[0] < b[0] ? -1 : 1)) : x);
  const out = [];
  for (const [k, w] of Object.entries(want)) {
    if (!(k in is)) { out.push(`${k}: not on the page`); continue; }
    if (canon(is[k]) === canon(w)) continue;
    const inner = !Array.isArray(w) && Object.keys({ ...w, ...is[k] }).find(g => canon(is[k][g]) !== canon(w[g]));
    out.push(inner ? `${k} «${inner}»: the page reads ${canon(is[k][inner])}, the data give ${canon(w[inner])}` : `${k}: the page reads ${canon(is[k])}, the data give ${canon(w)}`);
  }
  return out;
}
