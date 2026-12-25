// The figures the boards must show, for every check that reads them. Three things, kept apart on purpose:
//   TALLY, XL, REF   typed by hand from the approved register: a slip in src/data/events.json does not pass unseen
//   expected()       computed here, in Node, from events.json; nothing is imported from the page's own scripts
//   READ             read off the page by name, never by position; the same for the laptop stage and the phone view
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { CONTEXT, GOV, LINE } from '../../src/data/context.js';

const DATA = join(fileURLToPath(new URL('../..', import.meta.url)), 'src', 'data', 'events.json');
export const load = () => JSON.parse(readFileSync(DATA, 'utf8'));

/* the approved list of 2026-12-22: 242 events, by year, topic, lead, place, turning point, meeting, centre and the emirate's role (r0: none named) */
export const TALLY = {
  y: { 2016: 8, 2017: 11, 2018: 12, 2019: 24, 2020: 25, 2021: 16, 2022: 26, 2023: 27, 2024: 26, 2025: 33, 2026: 34 },
  t: { n: 51, c: 47, d: 28, g: 26, b: 24, o: 19, e: 16, s: 16, f: 15 },
  l: { em: 119, br: 49, ot: 38, ce: 25, mi: 11 },
  p: { mk: 9, hj: 7, ba: 7, ql: 7, bj: 6, qu: 6, aq: 6, md: 4, bh: 3, gz: 1, '': 186 },
  m: { 1: 54, 0: 188 }, x: { 1: 64, 0: 178 }, c: { 1: 47, 0: 195 }, r: { r1: 20, r2: 12, r3: 37, r4: 10, r0: 163 },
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

/* the numbers board 1's reading card must give for a selection { t, mo, l, k, y: [from, to] }, line by line; one or two points of
   difference are written in words. Null where nothing is left to read */
export function reading(D, { t, mo, l, k, y = [2016, 2026] } = {}) {
  const EV = D.ev.filter(e => e.t), before = EV.filter(e => (!t || e.t === t) && (!mo || e.mo === mo) && (!l || e.l === l) && e.y >= y[0] && e.y <= y[1]), ev = before.filter(e => !k || e[k]), N = n(ev); if (!N) return null;
  const whole = y[0] === 2016 && y[1] === 2026 && !mo && !l, topic = t || (k === 'c' ? 'c' : ''), of = (a, b) => b < 10 ? [a, b] : [pct(a, b), a, b], span = (a, b) => ev.filter(e => e.y >= a && e.y <= b), out = [];
  const official = id => { const r = CONTEXT.find(c => c.id === id); return [...(r.value == null ? [] : [r.value]), ...(r.period.match(/\d+/g) || []).map(Number)]; };
  if (whole && !t && !k) {
    const dec = ev.filter(e => e.mo === 12), met = ev.filter(e => e.x), rest = ev.filter(e => !e.x);
    out.push([+(n(span(2016, 2018)) / 3).toFixed(1), 2019, +(n(span(2019, 2026)) / 8).toFixed(1), 2019], [n(dec), pct(n(dec), N), m(dec), pct(m(dec), n(dec))], [pct(m(met), n(met)), m(met), n(met), pct(m(rest), n(rest)), m(rest), n(rest)], official(LINE.all));
  } else {
    if (whole && topic === 'c' && (!k || k === 'c')) out.push(...[[2016, 2020], [2021, 2026]].map(([a, b]) => { const v = span(a, b); return [a, b, n(v), m(v), n(v.filter(e => e.l === 'ce'))]; }));
    else {
      const all = k === 'm' ? before : ev, base = pct(m(EV), n(EV)), is = pct(m(all), n(all)), d = Math.abs(is - base), ids = new Set(D.th.flatMap(p => p.ids));
      out.push(!m(all) ? n(all) < 10 ? [] : [base] : [...of(m(all), n(all)), ...(n(all) < 10 || !d ? [] : [base, ...(d > 2 ? [d] : [])])], of(n(ev.filter(e => ids.has(e.i))), N));
    }
    if (LINE[topic]) out.push(official(LINE[topic]));
  }
  return out;
}
/* the selections the card is read under: each topic, lead, year, month and kind alone, then a topic with a lead, a year or a kind */
export function selections(D) {
  const T = Object.keys(D.names).map(t => ({ t })), L = Object.keys(TALLY.l).map(l => ({ l })), Y = YEARS.map(y => ({ y: [y, y] })), K = ['m', 'x', 'c'].map(k => ({ k }));
  return [{}, ...T, ...L, ...Y, ...K, ...YEARS.concat(2027).map((_, i) => ({ mo: i + 1 })), { y: [2016, 2020] }, { t: 'c', y: [2021, 2026] }, { t: 'c', k: 'c' }, ...T.flatMap(a => [...L, ...Y, ...K].map(b => ({ ...a, ...b })))].filter(s => reading(D, s));
}
/* the numbers in the middle of the clock and of the ring of leads, each with its word: which form a number takes is asked of the language's own rules, not of the page.
   100, 101, 200 take the singular, as 1 does. MIDDLE runs inside the page; tight = the word stands out of the ring it is in */
const ARABIC = new Intl.PluralRules('ar'), word = (k, [one, two, few, many]) => ({ zero: few, one, two, few, many, other: one })[ARABIC.select(k)];
export const middle = (D, sel) => { const ev = shown(D, sel); return { clock: `${n(ev)} ${word(n(ev), ['حدث', 'حدثان', 'أحداث', 'حدثاً'])}`, ring: `${m(ev)} ${word(m(ev), ['نقطة فارقة', 'نقطتان فارقتان', 'نقاط فارقة', 'نقطة فارقة'])}`, tight: false }; };
export const MIDDLE = () => {
  const last = q => [...document.querySelector(q).children].filter(x => x.tagName === 'text').slice(-2), say = q => last(q).map(x => x.textContent).join(' '), s = document.querySelector('#donut'), v = s.viewBox.baseVal, b = last('#donut')[1].getBBox();
  const inner = Math.min(...[...s.querySelectorAll('path')].flatMap(x => [...x.getAttribute('d').matchAll(/A([\d.]+)/g)].map(a => +a[1]))), far = Math.max(...[b.x, b.x + b.width].flatMap(x => [b.y, b.y + b.height].map(y => Math.hypot(x - v.width / 2, y - v.height / 2))));
  return { clock: say('#clock'), ring: say('#donut'), tight: far > inner };
};
/* runs inside the page: makes each selection by the page's own controls, and gives back what the card then reads, in how many lines, and what
   is cut off or pushed. names = LEAD of copy.js, with which the names of the legend's buttons begin. The page needs KIT, below, first */
export const CARDS = ([list, names]) => {
  const q = s => document.querySelector(s), press = (s, v) => [...document.querySelectorAll(s)].find(v).click(), K = window.__K || 1, card = q('#ins').closest('.card'), tall = () => Math.round(q('#b0 .low').getBoundingClientRect().height / K);
  const nums = s => (s.replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(\.\d+)?/g) || []).map(Number), was = tall();
  return list.map(({ t, l, y, k, mo }) => {
    q('#clear').click(); if (t) { q('#topic').value = t; q('#topic').dispatchEvent(new Event('change')); } if (l) press('#dleg button', b => b.getAttribute('aria-label').startsWith(names[l] + '،')); if (k) press('.kind button', b => b.dataset.v === k);
    if (mo) document.querySelectorAll('#clock [fill="transparent"]')[mo - 1].dispatchEvent(new MouseEvent('click', { bubbles: true })); if (y) { press('.yrs button', b => +b.dataset.v === y[0]); if (y[1] !== y[0]) press('.yrs button', b => +b.dataset.v === y[1]); }
    const li = [...document.querySelectorAll('#ins li')], c = card.getBoundingClientRect(), lines = li.map(n => { const r = document.createRange(); r.selectNodeContents(n); return Math.round(r.getBoundingClientRect().height / K / parseFloat(getComputedStyle(n).lineHeight)) || 1; });
    return { middle: window.__middle(), says: li.map(n => nums(n.textContent)), text: li.map(n => n.textContent).join(' | '), lines: lines.reduce((a, b) => a + b, 0), grown: tall() - was, out: li.some(n => { const r = n.getBoundingClientRect(); return r.bottom > c.bottom + 1 || r.left < c.left || r.right > c.right || n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1; }) };
  });
};
/* what is wrong with them, a line each. fixed: the card shares its row with others, and may not make it taller */
export function misread(D, list, got, fixed) {
  return list.flatMap((s, i) => { const g = got[i], who = JSON.stringify(s), want = reading(D, s), bad = [];
    const mid = JSON.stringify(middle(D, s)); if (JSON.stringify(g.middle) !== mid) bad.push(`${who} in the middle of the clock and the ring ${JSON.stringify(g.middle)}, not ${mid}`);
    if (JSON.stringify(g.says) !== JSON.stringify(want)) bad.push(`${who} reads «${g.text}», the data give ${JSON.stringify(want)}`);
    if (g.lines > 5) bad.push(`${who} takes ${g.lines} lines`); if (g.out) bad.push(`${who} is cut off`); if (fixed && g.grown) bad.push(`${who} makes the row ${g.grown}px taller`); return bad; });
}

/* board 2 under a lens (l, x or r) and a selection: each group's share of turning points (under ten events the counts alone), and the events of every node. The events in which
   the register names no role of the emirate are told apart by who leads them */
const shown = (D, { t, mo, l, k, y = [2016, 2026] } = {}) => D.ev.filter(e => e.t && (!t || e.t === t) && (!mo || e.mo === mo) && (!l || e.l === l) && (!k || e[k]) && e.y >= y[0] && e.y <= y[1]);
export function paths(D, copy, lens = 'l', sel = {}) {
  const ev = shown(D, sel);
  const side = { l: e => copy.LEAD[e.l], x: e => copy.CROSS[e.x], r: e => copy.ROLE[e.r === 'r0' ? (e.l === 'em' ? 'r0e' : 'r0o') : e.r] }[lens], by = f => ev.reduce((o, e) => { (o[f(e)] ||= []).push(e); return o; }, {}), count = o => Object.fromEntries(Object.entries(o).map(([name, v]) => [name, n(v)]));
  return { rates: Object.fromEntries(Object.entries(by(side)).map(([name, v]) => [name, n(v) < 10 ? [m(v), n(v)] : [pct(m(v), n(v)), m(v), n(v)]])), nodes: { groups: count(by(side)), topics: count(by(e => D.names[e.t])) } };
}
/* the side card's bars, against the counts beside them: .45rem and up to .6 more, by the square root of the group's part of the largest. bars = what THICK gives */
export const THICK = () => [...document.querySelectorAll('#rate button')].map(b => [+b.querySelector('.note').textContent.match(/\d+$/)[0], parseFloat(getComputedStyle(b.querySelector('.bar')).height) / parseFloat(getComputedStyle(document.documentElement).fontSize)]);
export const uneven = bars => { const most = Math.max(...bars.map(b => b[0])); return bars.filter(([v, h]) => Math.abs(h - .45 - .6 * Math.sqrt(v / most)) > .01).map(([v, h]) => `the bar of ${v} events is ${h.toFixed(2)}rem thick`); };
/* runs inside the page: makes a selection by the page's own controls. home = the board to come back to (a lead or a month is chosen on board 1) */
const PICK = ({ t, l, y, k, mo }, home, names) => {
  const q = s => document.querySelector(s), press = (s, v) => [...document.querySelectorAll(s)].find(v).click(), board = i => document.querySelectorAll('nav button')[i].click();
  q('#clear').click(); if (l || mo) { board(0); if (l) press('#dleg button', b => b.getAttribute('aria-label').startsWith(names[l] + '،')); if (mo) document.querySelectorAll('#clock [fill="transparent"]')[mo - 1].dispatchEvent(new MouseEvent('click', { bubbles: true })); board(home); }
  if (t) { q('#topic').value = t; q('#topic').dispatchEvent(new Event('change')); } if (k) press('.kind button', b => b.dataset.v === k); if (y) { press('.yrs button', b => +b.dataset.v === y[0]); if (y[1] !== y[0]) press('.yrs button', b => +b.dataset.v === y[1]); }
};
/* runs inside the page, on board 2: under each selection what the board reads, the labels that lie on one another, and those that stand out of
   the drawing. The page needs KIT, below, first */
export const FLOWS = ([list, lens, names]) => {
  const K = window.__K || 1; document.querySelector(`.lens button[data-v="${lens}"]`).click();
  return list.map(s => {
    window.__pick(s, 1, names); const box = document.querySelector('#flow').getBoundingClientRect(), g = [...document.querySelectorAll('#flow text')].map(x => [x.textContent, x.getBoundingClientRect()]), hits = [], out = [];
    g.forEach(([a, r], i) => { const over = Math.max(box.left - r.left, r.right - box.right, box.top - r.top, r.bottom - box.bottom) / K; if (over > 4) out.push(`${a} (${over.toFixed(1)}px)`); g.slice(i + 1).forEach(([b, z]) => { if (Math.min(r.right, z.right) - Math.max(r.left, z.left) > 2 * K && Math.min(r.bottom, z.bottom) - Math.max(r.top, z.top) > .34 * Math.min(r.height, z.height)) hits.push(`«${a}» on «${b}»`); }); });
    return { ...window.__read(), bars: window.__thick(), hits, out };
  });
};
/* what is wrong with them, a line each */
export const misflow = (D, copy, lens, list, got) => list.flatMap((s, i) => { const who = `«${lens}» ${JSON.stringify(s)}`, g = got[i]; return [...differ(g, paths(D, copy, lens, s)), ...uneven(g.bars), g.hits.length && 'labels on labels: ' + g.hits.slice(0, 2).join(', '), g.out.length && 'out of the drawing: ' + g.out.slice(0, 2).join(', ')].filter(Boolean).map(w => `${who} ${w}`); });

/* runs inside the page: board 2's pin as a reader sees it. What the bar offers; what is pressed, by name; the events of the lit ribbons that
   leave the groups and of those that reach the outcome; and whatever of the drawing lies under the bar's buttons */
export const PINNED = () => {
  const bar = document.querySelector('#pin'), r = bar.getBoundingClientRect(), all = q => [...document.querySelectorAll('#flow ' + q)], label = n => n.getAttribute('aria-label'), K = window.__K || 1;
  const lit = all('path').filter(p => +getComputedStyle(p).opacity === 1), sum = a => a.reduce((s, p) => s + p._v.length, 0), first = p => !/^o[01]$/.test(p._t[0]);
  return { bar: r.width > 0 && getComputedStyle(bar).visibility !== 'hidden' ? [...bar.children].map(n => n.textContent.trim()).join(' | ') : '', name: r.width ? label(bar.children[0]) : '', on: all('[aria-pressed=true]').map(label).join(' | '), lit: lit.length === all('path').length ? 'all' : [sum(lit.filter(first)), sum(lit.filter(p => !first(p)))].join(),
    under: r.width ? all('text,rect,path').filter(n => { const q = n.getBoundingClientRect(); return [...bar.children].map(b => b.getBoundingClientRect()).some(r => Math.min(r.right, q.right) - Math.max(r.left, q.left) > K && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > K); }).map(n => label(n) || n.textContent) : [], dlg: document.querySelector('#dlg').open ? document.querySelectorAll('#dl li').length : 0 };
};

/* board 3 under a selection: at each place its events and their turning points, as many dots of each colour; the events of each band, by the
   governorates it holds (GOV); the caravan's named stops with their dates, joined two by two, only when its topic is chosen. read = its
   three readings: 'n' the events; 'pop' the same with the rate for 10,000 people between brackets, over the whole decade alone, and none for
   Raghadan; 'npo' the associations of 2026 with theirs, which know no selection. note = the words that must stand beside the map */
const HUE = { p: '15,49,68', em: '38,151,152', c: '145,193,194', br: '63,83,97', ot: 'ring 159,170,178' }; // the groups' colours: navy, teal, light teal, a grey, and a ring of a lighter one
const GROUPED = [['p', e => e.p], ['em', e => !e.p && !e.c && e.l === 'em'], ['c', e => !e.p && e.c], ['br', e => !e.p && !e.c && ['br', 'mi'].includes(e.l)], ['ot', e => !e.p && !e.c && ['ot', 'ce'].includes(e.l)]];
const STOP = { 679: 'md', 1095: 'aq', 1096: 'ql', 701: 'hj' };
export function spots(D, copy, sel = {}, read = 'n') {
  const ev = shown(D, sel), at = p => ev.filter(e => e.p === p), name = p => copy.PL[p][0], npo = read === 'npo', stops = sel.t === 'g' && !npo ? ev.filter(e => STOP[e.i]) : [], whole = !Object.keys(sel).length;
  const rate = (v, p, d) => (Math.round(v / GOV[p].pop * 1e4 * 10 ** d) / 10 ** d).toFixed(d), per = p => read !== 'pop' || !whole ? '' : p === 'ba' ? `(${copy.UNCOUNTED})` : rate(n(at(p)), p, 1);
  return {
    map: Object.fromEntries(Object.entries(GOV).map(([p, g]) => npo ? [g.name.split(' (')[0], { n: g.n26, dots: [0, 0], per: rate(g.n26, p, 2) }] : [name(p), { n: n(at(p)), dots: [n(at(p)), m(at(p))], per: per(p) }])),
    note: copy.MAPS[npo ? 'npo' : read === 'n' ? 'events' : whole ? 'rate' : 'some'] + (n(stops) ? copy.MAPS.caravan(n(stops)) : ''),
    bands: npo ? {} : Object.fromEntries([...new Set(Object.values(GOV).map(g => g.band))].map(b => [b, n(ev.filter(e => e.p && GOV[e.p].band === b))]).filter(b => b[1])),
    stops: Object.fromEntries(stops.map(e => [name(STOP[e.i]), `${+e.iso.slice(8)}/${+e.iso.slice(5, 7)}`])), legs: n(stops) ? ['md to aq', 'aq to ql', 'ql to hj'] : [],
    named: [n(ev.filter(e => e.p)), n(ev)], head: { 1: 'فيه', 2: 'فيهما' }[n(ev)] || 'فيها', lip: 1, area: npo ? [1] : [],
    // the dot chart: the groups one after another, each in its colour; its key: a count, and its share of what is shown when that is ten events or more
    dots: GROUPED.map(([w, f]) => [HUE[w], n(ev.filter(f))]).filter(g => g[1]),
    who: Object.fromEntries(GROUPED.map(([w, f], i) => [copy.GROUPS[i][1], [HUE[w], n(ev.filter(f)), ...(n(ev) < 10 ? [] : [pct(n(ev.filter(f)), n(ev))])]])),
  };
}
/* runs inside the page: the words of the map that lie on one another or run together, on a disc, under the key or out of the drawing; and a leg of
   the caravan nearer than 3 px to a word or to a place it does not join */
const CLEAR = () => {
  const K = window.__K || 1, box = document.querySelector('#map').getBoundingClientRect(), key = document.querySelector('.rd').getBoundingClientRect(), all = q => [...document.querySelectorAll('#map ' + q)], out = [], hits = [];
  const words = all('text').map(x => [x.textContent, x.getBoundingClientRect(), x.parentNode]), discs = all('g[data-p]').map(g => [g.dataset.p, g.querySelector('circle').getBoundingClientRect()]), meet = (r, z) => [Math.min(r.right, z.right) - Math.max(r.left, z.left), Math.min(r.bottom, z.bottom) - Math.max(r.top, z.top)].map(v => v / K);
  words.forEach(([a, r, of], i) => {
    const over = Math.max(box.left - r.left, r.right - box.right, box.top - r.top, r.bottom - box.bottom) / K; if (over > 4) out.push(`${a} (${over.toFixed(1)}px)`);
    words.slice(i + 1).forEach(([b, z]) => { const [x, y] = meet(r, z), line = y * K > .5 * Math.min(r.height, z.height); if (x > 2 && y * K > .34 * Math.min(r.height, z.height)) hits.push(`«${a}» on «${b}»`); else if (line && x > -3) hits.push(`«${a}» runs into «${b}»`); });
    discs.forEach(([p, z]) => { const x = (z.left + z.right) / 2, y = (z.top + z.bottom) / 2, gap = (Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)) - z.width / 2) / K; if (gap < -2) hits.push(`«${a}» on the disc of ${p}`); });
  });
  all('.way').forEach((w, i) => { const L = w.getTotalLength(), m = w.getScreenCTM(), near = new Set(), end = [0, L].map(d => w.getPointAtLength(d).matrixTransform(m)), own = discs.filter(([, z]) => end.some(q => Math.hypot(q.x - (z.left + z.right) / 2, q.y - (z.top + z.bottom) / 2) < 3)), away = (q, z) => Math.hypot(q.x - (z.left + z.right) / 2, q.y - (z.top + z.bottom) / 2) - z.width / 2;
    for (let d = 0; d <= L; d += 2) { const q = w.getPointAtLength(d).matrixTransform(m); if (own.some(([, z]) => away(q, z) < 0)) continue;
      words.forEach(([a, r]) => { if (Math.hypot(Math.max(r.left - q.x, 0, q.x - r.right), Math.max(r.top - q.y, 0, q.y - r.bottom)) / K < 3) near.add(`«${a}»`); }); discs.forEach(([p, z]) => { if (!own.some(o => o[0] === p) && away(q, z) / K < 3) near.add('the disc of ' + p); }); }
    if (near.size) hits.push(`leg ${i + 1} of the caravan through ${[...near].join(', ')}`); });
  [...words, ...discs].forEach(([a, r]) => { if (Math.min(...meet(r, key)) > 1) hits.push(`«${a}» under the key`); });
  return { hits, out };
};
/* runs inside the page, on board 3, after KIT: what it reads under each selection, and how its words stand */
export const MAPS = ([list, names, read = 'n']) => list.map(s => { document.querySelector(`#read button[data-v="${read}"]`).click(); window.__pick(s, 2, names); return { ...window.__read(), ...window.__clear() }; });
/* the selections its two other readings are read under: they draw the counts and the associations the same way whatever is chosen */
export const FEW = [{}, { t: 'g' }, { t: 'n' }, { k: 'm' }, { l: 'br' }, { mo: 12 }, { y: [2023, 2023] }, { y: [2019, 2022] }, { t: 'g', y: [2023, 2023] }];
/* what is wrong with them, a line each */
export const mismap = (D, copy, list, got, read) => list.flatMap((s, i) => { const g = got[i]; return [...differ(g, spots(D, copy, s, read)), g.hits.length && 'words that meet: ' + g.hits.slice(0, 3).join(', '), g.out.length && 'out of the drawing: ' + g.out.slice(0, 2).join(', ')].filter(Boolean).map(w => `${JSON.stringify(s)} ${w}`); });
/* runs inside the page: the band whose drawn shape holds each place's own point */
export const STANDS = () => Object.fromEntries([...document.querySelectorAll('#map g[data-p]')].map(g => { const c = g.querySelector('circle'), q = c.ownerSVGElement.createSVGPoint(); q.x = +c.getAttribute('cx'); q.y = +c.getAttribute('cy'); return [g.dataset.p, [...document.querySelectorAll('#map [data-band]')].filter(b => b.isPointInFill(q)).map(b => b.dataset.band).join(' and ')]; }).concat([...document.querySelectorAll('#map [data-band]')].map(b => { const x = [...document.querySelectorAll('#map text')].find(t => t.textContent === b.dataset.band), r = x?.getBBox(), q = b.ownerSVGElement.createSVGPoint(); if (!r) return [b.dataset.band, '']; q.x = r.x + r.width / 2; q.y = r.y + r.height / 2; return [b.dataset.band, [...document.querySelectorAll('#map [data-band]')].filter(o => o.isPointInFill(q)).map(o => o.dataset.band).join(' and ')]; })));
/* the places that stand elsewhere than GOV puts them, a line each */
export const misplaced = is => [...Object.entries(GOV), ...[...new Set(Object.values(GOV).map(g => g.band))].map(b => [b, { name: 'the name ' + b, band: b }])].filter(([p, g]) => is[p] !== g.band).map(([p, g]) => `${g.name} is drawn in «${is[p] || 'no band'}», not in ${g.band}`);

/* board 4: the filled cells of its matrix, each with its events; and the eight points of the curve, with every event of the programmes counted there */
export const cells = D => { const BY = new Map(D.ev.map(e => [e.i, e])), out = []; for (const c of [...new Set(D.th.map(t => t.a))].sort()) for (let y = c; y <= 2026; y++) { const of = D.th.filter(t => t.a === c), at = t => t.ids.map(i => BY.get(i)).filter(e => e.y === y), on = of.filter(t => n(at(t))); if (n(on)) out.push({ c, y, on: n(on), of: n(of), ev: [...new Set(on.flatMap(at))] }); } return out; };
export const points = D => { const BY = new Map(D.ev.map(e => [e.i, e])); return Array.from({ length: 8 }, (_, k) => [...new Set(D.th.filter(t => t.a <= 2019 && (t.z - t.a >= k || t.z >= 2025)).flatMap(t => t.ids))].map(i => BY.get(i))); };
/* the titles of the lists that the points open, typed by hand */
export const LISTS = ['كل أحداث 13 برنامجاً من 13 عند البداية: 84 حدثاً', 'كل أحداث 12 برنامجاً من 13 بعد سنة، وظهر 6 منها في هذا العمر بعينه: 83 حدثاً', 'كل أحداث 12 برنامجاً من 13 بعد سنتين، وظهر 8 منها في هذا العمر بعينه: 83 حدثاً', 'كل أحداث 12 برنامجاً من 13 بعد 3 سنوات، وظهر 4 منها في هذا العمر بعينه: 83 حدثاً',
  'كل أحداث 12 برنامجاً من 13 بعد 4 سنوات، وظهر 6 منها في هذا العمر بعينه: 83 حدثاً', 'كل أحداث 10 برامج من 13 بعد 5 سنوات، وظهر 4 منها في هذا العمر بعينه: 78 حدثاً', 'كل أحداث 10 برامج من 13 بعد 6 سنوات، وظهر 8 منها في هذا العمر بعينه: 78 حدثاً', 'كل أحداث 9 برامج من 13 بعد 7 سنوات، وظهر 6 منها في هذا العمر بعينه: 74 حدثاً'];
/* runs inside the page, on board 4: presses every filled cell and every point, and gives back the title of what opens and its events */
export const OPENS = () => { const d = document.querySelector('#dlg'), see = q => [...document.querySelectorAll(q)].map(x => { x.dispatchEvent(new MouseEvent('click', { bubbles: true })); const is = d.open ? [document.querySelector('#dt').textContent, [...d.querySelectorAll('#dl li p:first-child')].map(p => p.textContent)] : ['nothing', []]; d.close(); return is; }); return { cells: see('#co>button:not(.lb)'), points: see('#surv rect[fill="transparent"]') }; };
/* what is wrong with them, a line each */
export function misopened(D, is) {
  const same = (got, ev) => JSON.stringify([...got].sort()) === JSON.stringify(ev.map(e => e.e.replace(/<[^>]+>/g, '')).sort()), C = cells(D), P = points(D), bad = [];
  if (is.cells.length !== C.length || is.points.length !== P.length) bad.push(`${is.cells.length} cells and ${is.points.length} points open something, not ${C.length} and ${P.length}`);
  C.forEach(({ c, y, on, of, ev }, i) => { const [title, got] = is.cells[i] || ['', []]; if (!title.startsWith(`فوج ${c}، سنة ${y}، ظهر ${on} من ${of}: `) || !same(got, ev)) bad.push(`the cell ${c}, ${y} opens «${title}» with ${got.length} events, not ${ev.length}`); });
  P.forEach((ev, k) => { const [title, got] = is.points[k] || ['', []]; if (title !== LISTS[k] || !same(got, ev)) bad.push(`the point +${k} opens «${title}» with ${got.length} events, not «${LISTS[k]}»`); });
  return bad;
}
/* runs inside the page, on board 4: the words of the curve that lie on one of its two lines */
export const CROSSED = () => { const K = window.__K || 1, words = [...document.querySelectorAll('#surv text')].map(t => [t.textContent, t.getBoundingClientRect()]), hit = new Set(); document.querySelectorAll('#surv .counted,#surv .exact').forEach(w => { const m = w.getScreenCTM(), L = w.getTotalLength(); for (let d = 0; d <= L; d += 2) { const q = w.getPointAtLength(d).matrixTransform(m); /* a line box is taller than its letters */ words.forEach(([a, r]) => { const lift = .18 * r.height; if (q.x > r.left - K && q.x < r.right + K && q.y > r.top + lift && q.y < r.bottom - lift) hit.add(`«${a}» on the line ${w.getAttribute('class')}`); }); } }); return [...hit]; };

/* board 5, the card of a year: its four figures and the share in its ring; its three leading classes, each with the length of its bar in hundredths of the
   largest class of any year; and the events of the register in which the emirate meets the ministry, which are another count */
const klass = r => [...r.k.matchAll(/([^،()]+) \((\d+)\)/g)].map(a => [a[1].trim(), +a[2]]);
export const meets = (D, y) => D.ev.filter(e => e.y === y && e.x);
export const yearCard = (D, y) => { const r = D.xl.find(a => a.y === y), top = Math.max(...D.xl.flatMap(klass).map(a => a[1])); return { year: y, card: [r.p, r.v, r.x, (100 * r.v / r.p).toFixed(1)].map(Number), ring: pct(r.x, r.v), classes: Object.fromEntries(klass(r).map(([name, v]) => [name, [v, pct(v, top)]])), met: n(meets(D, y)) }; };

/* the window of events. What an event says there, word for word, and the badge of its source: OFFICIAL is typed by hand here too */
const OFFICIAL = ['Emara_Albaha', 'HRSD_SA', 'SPAregions', 'واس', 'hrsd.gov.sa', 'Ahmed_S_Alrajhi'], bare = s => s.replace(/<[^>]+>/g, '');
const says = (D, e) => [bare(e.e), bare([e.w, D.names[e.t], e.m ? 'نقطة فارقة' : '', e.n].filter(Boolean).join(' · ')), `المصدر: ${e.s} ${OFFICIAL.includes(e.s) ? 'مصدر رسمي' : 'مصدر علني آخر'}`];
/* the month's name is searched too, and shown nowhere on an event: typed by hand, as the names of the sources are */
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
/* one spelling for several, by a table of its own */
const ALIKE = Object.fromEntries(['أا', 'إا', 'آا', 'ةه', 'ىي', 'ئي', 'ؤو', ...[...'0123456789'].flatMap((d, i) => [String.fromCharCode(0x660 + i) + d, String.fromCharCode(0x6F0 + i) + d])].map(([a, b]) => [a, b])), alike = s => [...s.toLowerCase()].filter(c => !/[\u0640\u064B-\u0652]/.test(c)).map(c => ALIKE[c] ?? c).join('');
/* the events that three of the searches find, typed here so that the data and the rule above are held to them: a word typed without the hamza of its waw, one without the hamza of its ya, and a month */
export const FOUND = { 'موسسة': 9, 'جايزة': 12, 'ديسمبر': 50 };
export const SEARCHES = ['', 'أمير منطقة الباحة', 'امير منطقه الباحه', 'أَمِير', '2024', '٢٠٢٤', '12/2023', 'نقطة فارقة', 'مصدر رسمي', 'علني اخر', 'emara_albaha', 'ذوي  الإعاقة قلوة', 'الأسرة المنتجة', 'مبـــادرة', 'لا يوجد هذا', ...Object.keys(FOUND)];
/* what the list must hold for these events, a search and the turning points alone: each year with its count and its events, and the line that counts them */
export function listed(D, ev, find = '', only = false) {
  const words = alike(find).split(/\s+/).filter(Boolean), on = ev.filter(e => (!only || e.m) && words.every(w => alike([...says(D, e), MONTHS[e.mo - 1]].join(' ')).includes(w))), years = [...new Set(ev.map(e => e.y))];
  return { years: years.length > 1 ? Object.fromEntries(years.map(y => [y, n(on.filter(e => e.y === y))]).filter(a => a[1])) : {}, events: on.map(e => says(D, e).join(' | ')).sort(), line: !words.length && !only ? '' : n(on) ? `المعروض: ${n(on)} من ${n(ev)}` : 'لا حدث يطابق البحث', points: [0, n(ev)].includes(m(ev)) ? '' : `النقاط الفارقة (${m(ev)})` };
}
/* runs inside the page: the same as a reader sees it, and how it stands. __sift types a search and presses the turning points' button when it has to */
export const LISTED = () => {
  const d = document.querySelector('#dlg'), q = s => d.querySelector(s), seen = x => x.getClientRects().length > 0, txt = x => x.textContent.replace(/\s+/g, ' ').trim(), num = s => /حدث واحد/.test(s) ? 1 : /حدثان/.test(s) ? 2 : +s.match(/\d+/)[0];
  // a year's events are those between its heading and the next, in the order of their dates
  const years = {}, order = []; let y = ''; [...d.querySelectorAll('#dl h3,#dl li')].filter(seen).forEach(x => { if (x.tagName === 'H3') { const [a, b] = txt(x).split(': '); y = a; years[y] = num(b); order.push([y, 0]); } else if (y) order.at(-1)[1]++; });
  const li = [...d.querySelectorAll('#dl li')].filter(seen), day = li.map(x => x.children[1].textContent.match(/\d+\/\d+\/\d{4}/)[0].split('/').reverse().map(v => v.padStart(2, '0')).join('')), K = window.__K || 1;
  return { years, events: li.map(x => [...x.children].map(txt).join(' | ')).sort(), line: txt(q('#dc')), points: seen(q('#dm')) ? txt(q('#dm')) : '', title: txt(q('#dt')), open: d.open, field: seen(q('#dq')) ? q('#dq').value : null, on: q('#dm').getAttribute('aria-pressed') === 'true',
    held: order.every(([y, c]) => years[y] === c) && day.every((v, i) => !i || day[i - 1] <= v), wide: d.scrollWidth - d.clientWidth, small: [...d.querySelectorAll('*')].filter(x => seen(x) && [...x.childNodes].some(c => c.nodeType === 3 && c.data.trim()) && parseFloat(getComputedStyle(x).fontSize) < 12).length, cut: [...d.querySelectorAll('header *,h3,.tag')].filter(x => seen(x) && getComputedStyle(x).display !== 'inline' && x.scrollWidth > x.clientWidth + 1).map(txt).join(' | ') };
};
export const SIFT = ([find, only]) => { const q = s => document.querySelector(s); q('#dq').value = find; q('#dq').dispatchEvent(new Event('input')); if ((q('#dm').getAttribute('aria-pressed') === 'true') !== only) q('#dm').click(); };
/* what is wrong with it, a line each */
export function mislisted(D, ev, is, find = '', only = false) {
  const { title, open, field, on, held, wide, small, cut, ...rest } = is, who = `«${find}»${only ? ' with the turning points alone' : ''}`;
  if (!only && ev.length === D.ev.length && FOUND[find] && is.events.length !== FOUND[find]) return [`${who} finds ${is.events.length} events, not ${FOUND[find]}`];
  return [...differ(rest, listed(D, ev, find, only)), !open && 'it is not open', !held && 'a year\'s heading and its events part, or the dates are out of order', wide > 0 && `it scrolls sideways, ${wide}px`, small && `${small} texts under 12px`, cut && `cut off: ${cut}`].filter(Boolean).map(w => `${who} ${w.slice(0, 260)}`);
}

/* names the page gives the groups; copy = src/data/copy.js, which is data, not drawing */
export function expected(D, copy) {
  const EV = D.ev.filter(e => e.t), BY = new Map(D.ev.map(e => [e.i, e])), { LEAD, PL, MO } = copy;
  const group = (names, k) => Object.fromEntries(Object.entries(names).map(([v, name]) => [name, EV.filter(e => String(e[k]) === v)]).filter(a => a[1].length));
  const map = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)]));
  const byYear = ev => YEARS.map(y => n(ev.filter(e => e.y === y)));
  const place = Object.fromEntries(Object.keys(PL).map(k => [k === 'ba' ? 'رغدان' : PL[k][0], EV.filter(e => e.p === k)]));
  const TH = D.th.map(t => { const ev = t.ids.map(i => BY.get(i)), c = {}; ev.forEach(e => { c[e.y] = (c[e.y] || 0) + 1; }); return { ...t, c }; });
  const first = [...new Set(TH.map(t => t.a))], old = TH.filter(t => t.a <= 2019), ages = Array.from({ length: 8 }, (_, k) => k);
  const kpi = [n(EV), m(EV), n(EV.filter(e => e.x)), n(EV.filter(e => e.c))];
  return {
    lens: { x: paths(D, copy, 'x'), r: paths(D, copy, 'r') }, // board 2 under its two other lenses
    1: {
      kpi,
      heat: map(group(D.names, 't'), v => [...byYear(v), n(v)]),
      years: byYear(EV),
      months: Object.fromEntries(MO.map((name, i) => [name, n(EV.filter(e => e.mo === i + 1))])),
      lead: map(group(LEAD, 'l'), v => [n(v), m(v), ...(n(v) < 10 ? [] : [pct(m(v), n(v))])]),
      says: reading(D),
    },
    2: { kpi, ...paths(D, copy) },
    3: { kpi, places: map(place, v => [...byYear(v), n(v)]), ...spots(D, copy) },
    4: {
      kpi: [n(TH), n(TH.filter(t => t.z >= 2025)), n(TH.filter(t => t.z < 2025))],
      lanes: Object.fromEntries(TH.map(t => [t.n, t.c])),
      // from one appearance to the next; three years apart or more, the line is dotted
      links: Object.fromEntries(TH.map(t => { const ys = Object.keys(t.c).map(Number); return [t.n, ys.slice(1).map((y, i) => `${ys[i]} to ${y}${y - ys[i] > 2 ? ', dotted' : ''}`)]; })),
      matrix: Object.fromEntries(first.map(c => { const v = TH.filter(t => t.a === c); return [c, YEARS.map((_, k) => c + k > 2026 ? 0 : n(v.filter(t => t.c[c + k])))]; })),
      // each filled cell: its programmes, the cohort's, and their events of that year, an event of two programmes once
      cells: Object.fromEntries(cells(D).map(c => [`${c.c} ${c.y}`, [c.on, c.of, n(c.ev)]])),
      // k years on: those seen at that age or after it, or in 2025 or 2026; and those seen at that very age
      curve: ages.map(k => n(old.filter(t => t.z - t.a >= k || t.z >= 2025)) + ' of ' + n(old)), exact: ages.map(k => n(old.filter(t => t.c[t.a + k]))),
      drawn: ages.map(k => [old.filter(t => t.z - t.a >= k || t.z >= 2025), old.filter(t => t.c[t.a + k])].map(v => pct(n(v), n(old)))), marks: ['10 من 13', '9 من 13', '6 من 13'],
    },
    5: { kpi: ['p', 'v', 'x'].map(k => D.xl.reduce((s, r) => s + r[k], 0)), posts: Object.fromEntries(D.xl.map(r => [r.y, r.p])), ...yearCard(D, 2024),
      // the columns by their height, on the posts' own scale; the circles by their area, in hundredths of the largest year of events; and the years whose circles stand out of their columns
      columns: D.xl.map(r => r.p), discs: D.xl.map(r => [r.v, r.x].map(v => pct(v, Math.max(...D.xl.map(a => a.v))))), loose: [] },
  };
}

/* runs inside the page: the figures of the board on screen, in the shape of expected() */
export const READ = () => {
  const b = +document.body.dataset.b + 1, all = q => [...document.querySelectorAll(q)], txt = x => x.textContent.trim();
  const nums = s => (s.replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(\.\d+)?/g) || []).map(Number);
  const num = s => /حدث واحد/.test(s) ? 1 : /حدثان|حدثين/.test(s) ? 2 : nums(s)[0] ?? 0;
  /* a grid whose rows are a label, eleven cells and perhaps a total */
  const rows = (q, len) => { const k = [...document.querySelector(q).children], o = {}; k.forEach((x, i) => { if (x.matches('button.lb')) o[txt(x)] = k.slice(i + 1, i + 1 + len).map(c => +txt(c) || 0); }); return o; };
  const hue = x => { const c = getComputedStyle(x), rgb = s => s.match(/\d+/g).join(); return /, 0\)/.test(c.backgroundColor) ? 'ring ' + rgb(c.boxShadow.match(/rgb\([^)]+\)/)[0]) : rgb(c.backgroundColor); };
  const kpi = all('.kpi b').map(x => nums(txt(x))[0]);
  if (b === 1) return { kpi, heat: rows('#heat', 12), years: all('#heat .yb span').map(x => +txt(x)),
    months: Object.fromEntries(all('#clock [fill="transparent"]').map(x => x.getAttribute('aria-label')).map(s => [s.split(' ')[0], num(s)])),
    lead: Object.fromEntries(all('#dleg li').map(x => [txt(x.querySelector('span')), nums(txt(x.querySelector('span:last-child')))])), says: all('#ins li').map(x => nums(txt(x))) };
  if (b === 2) return { kpi, rates: Object.fromEntries(all('#rate button').map(x => [txt(x.querySelector('.n span')), [...nums(txt(x.querySelector('b'))), ...nums(txt(x.querySelector('.note')))]])),
    // the nodes by their colour: groups navy, topics teal; on a phone the name is on the node and its label together
    nodes: Object.fromEntries([['groups', '#0F3144'], ['topics', '#269798']].map(([k, c]) => [k, Object.fromEntries(all(`#flow rect[fill="${c}"]`).map(x => (x.closest('[aria-label][role=button]')).getAttribute('aria-label').match(/^(.+?) (\d+ [^ ،]+|حدث واحد|حدثان)(،.*)?$/)).map(a => [a[1], num(a[2])]))])) };
  if (b === 3) return { kpi, places: rows('#pm', 12), named: txt(document.querySelector('#wh')).split(' من ').map(num), 
    dots: all('#wf i').map(hue).reduce((a, c) => { if (a.at(-1)?.[0] === c) a.at(-1)[1]++; else a.push([c, 1]); return a; }, []), who: Object.fromEntries(all('#wk button').map(x => [txt(x.querySelector('span')), [hue(x.querySelector('i')), ...nums(txt(x.querySelector('b')))]])), bands: Object.fromEntries(all('#map [data-of]').map(x => [x.dataset.of, num(txt(x))])),
    // a place on the map: its name, its count, and the dots in its disc, the orange ones apart; then the caravan's dates and legs
    map: Object.fromEntries(all('#map g[data-p]').map(g => { const t = [...g.querySelectorAll('text')].map(txt), of = c => g.querySelectorAll(`circle[fill="${c}"]`).length; return [t[0], { n: num(t[1]), dots: [of('#0F3144') + of('#F7941D'), of('#F7941D')], per: t.join(' ').match(/\(([\d.]+)\)|\(لا يُحسب\)/)?.reduce((a, b) => b || a) || '' }]; })), note: txt(document.querySelector('#mn')),
    stops: Object.fromEntries(all('#map .day').map(x => [txt(x.parentNode.querySelector('text')), txt(x)])), legs: all('#map .way').map(w => [0, w.getTotalLength()].map(d => { const q = w.getPointAtLength(d); return all('#map g[data-p]').find(g => { const c = g.querySelector('circle'); return Math.hypot(q.x - c.getAttribute('cx'), q.y - c.getAttribute('cy')) < 2; })?.dataset.p || 'nowhere'; }).join(' to ')),
    lip: all('#map text').filter(x => txt(x) === 'جرف السراة').length, head: txt(document.querySelector('#wh')).split(' ').at(-2),
    // the area of each disc of associations for one of them, against the largest place's: 1 for all when the area follows the number
    area: (() => { if (document.querySelector('#read [aria-pressed=true]')?.dataset.v !== 'npo') return []; const v = all('#map g[data-p]').map(g => g.querySelector('circle').getAttribute('r') ** 2 / num(txt(g.querySelectorAll('text')[1]))); return [...new Set(v.map(x => +(x / v[0]).toFixed(2)))]; })() };
  if (b === 4) { const lanes = {}; all('#ln .r:not(.hd)').forEach(r => { const o = lanes[txt(r.querySelector('.nm'))] = {}; r.querySelectorAll('.tk b').forEach(c => { o[c.getAttribute('aria-label').slice(-4)] = +txt(c); }); });
    return { kpi, lanes, matrix: Object.fromEntries(Object.entries(rows('#co', 11)).map(([k, v]) => [k.slice(0, 4), v])), // a link from the year of the appearance under its one end to that under the other
      links: Object.fromEntries(all('#ln .r:not(.hd)').map(r => { const chips = [...r.querySelectorAll('.tk b')].map(c => [c.getAttribute('aria-label').slice(-4), c.getBoundingClientRect()]), at = x => chips.find(([, q]) => x >= q.left && x <= q.right)?.[0] || 'nowhere'; return [txt(r.querySelector('.nm')), [...r.querySelectorAll('.tk u')].map(u => { const q = u.getBoundingClientRect(); return `${at(q.right)} to ${at(q.left)}${getComputedStyle(u).borderTopStyle === 'dotted' ? ', dotted' : ''}`; })]; })),
      cells: Object.fromEntries(all('#co>button:not(.lb)').map(x => { const s = x.getAttribute('aria-label').split('، '), [c, y] = [nums(s[0])[0], nums(s[1])[0]]; return [`${c} ${y}`, [+txt(x), nums(s[2])[1], num(s[3])]]; })),
      curve: all('#surv [fill="transparent"]').map(x => { const a = nums(x.getAttribute('aria-label').split('، ')[1]); return a[0] + ' of ' + a[1]; }), exact: all('#surv [fill="transparent"]').map(x => { const s = x.getAttribute('aria-label'); return +(s.match(/وظهر (\d+) منها/)?.[1] ?? nums(s.split('، ')[1])[0]); }),
      // the two lines as they are drawn, in the shares of their scale
      drawn: (() => { const y = q => document.querySelector('#surv .' + q).getAttribute('d').match(/-?[\d.]+ -?[\d.]+/g).map(a => +a.split(' ')[1]), g = all('#surv line').map(l => +l.getAttribute('y1')), foot = Math.max(...g), head = Math.min(...g), [a, b] = ['counted', 'exact'].map(q => y(q).map(v => Math.round(100 * (foot - v) / (foot - head)))); return a.map((v, i) => [v, b[i]]); })(), marks: all('#surv text').map(txt).filter(s => /^\d+ من \d+$/.test(s)).sort((a, b) => nums(b)[0] - nums(a)[0]) }; }
  return { kpi, posts: Object.fromEntries(all('#lens > g').map(g => [...g.querySelectorAll('text')].map(txt)).filter(a => a.length === 2).map(([p, y]) => [y, +p])), card: all('#yc dd').map(x => +txt(x)), year: +txt(document.querySelector('#yc .yy')), ring: num(txt(document.querySelector('#yc .yd'))), met: num(txt(document.querySelector('#yc .clr'))),
    classes: Object.fromEntries(all('#yc .cl li').map(x => [txt(x.querySelector('span')), [+txt(x.querySelector('b')), Math.round(100 * x.querySelector('u').getBoundingClientRect().width / x.querySelector('i').getBoundingClientRect().width)]])),
    ...(() => {
      const at = (x, ...k) => k.map(a => +x.getAttribute(a)), g = all('#lens > g').filter(x => x.querySelector('.posts')).map(x => ({ y: txt(x.querySelectorAll('text')[1]), p: +txt(x.querySelector('text')), c: at(x.querySelector('.posts'), 'x', 'y', 'width', 'height'), e: at(x.querySelector('.events'), 'cx', 'cy', 'r'), s: at(x.querySelector('.shared'), 'cx', 'cy', 'r') }));
      const most = Math.max(...g.map(a => a.p)), tall = Math.max(...g.map(a => a.c[3])), wide = Math.max(...g.map(a => a.e[2]));
      return { columns: g.map(a => Math.round(most * a.c[3] / tall)), discs: g.map(a => [a.e, a.s].map(d => Math.round(100 * (d[2] / wide) ** 2))),
        loose: g.filter(({ c: [x, y, w, h], e: [cx, cy, r], s: [sx, sy, t] }) => cx - r < x || cx + r > x + w || cy - r < y || cy + r > y + h || Math.hypot(cx - sx, cy - sy) + t > r + .1).map(a => a.y) };
    })() };
};

/* what CARDS, FLOWS and MAPS need in the page before they run */
export const KIT = `window.__read = ${READ}; window.__thick = ${THICK}; window.__pick = ${PICK}; window.__clear = ${CLEAR}; window.__middle = ${MIDDLE}`;

/* runs inside the page: the cells of the heat map that promise what they do not hold, or hold what they do not promise: one with no events is disabled by its
   name for a screen reader, points at nothing, and says that there are none */
export const IDLE = () => { const all = [...document.querySelectorAll('#heat button.c')], empty = all.filter(b => !b.textContent); return { empty: empty.length, wrong: all.filter(b => { const on = !!b.textContent, name = b.getAttribute('aria-label') || ''; return on !== b.classList.contains('hit') || on !== (b.getAttribute('aria-disabled') !== 'true') || on !== (getComputedStyle(b).cursor === 'pointer') || on === name.endsWith('لا أحداث') || !/20\d\d/.test(name); }).map(b => b.getAttribute('aria-label')) }; };
/* what a button shows as a number, its name says too, for whoever hears the page and does not see it: the legend's leads, board 2's groups, board 3's years of a
   place. CALLED runs inside the page: [the name, the numbers shown]; the share is left out of both, and a lead with no turning points names none */
export const CALLED = () => { const nums = s => (s.match(/\d+/g) || []).map(Number), b = q => [...document.querySelectorAll(`#b${document.body.dataset.b} ${q}`)].map(x => [x.getAttribute('aria-label'), x]);
  return [...b('#dleg button').map(([n, x]) => [n, nums(x.querySelector('span:last-child').textContent).slice(0, 2).filter((v, i) => !i || v)]), ...b('#rate button').map(([n, x]) => [n, nums(x.querySelector('.note').textContent)]), ...b('#pm button.c').map(([n, x]) => [n, nums(x.textContent)])]; };
export const miscalled = got => got.filter(([name, shows]) => { const says = name.split('، ').slice(1).join('، ').replace(/(?:حدث|نقطة فارقة) واحدة?/g, '1').replace(/حدثان|نقطتان فارقتان/g, '2').match(/\d+/g) || []; return says.map(Number).join() !== shows.join(); }).map(([name, shows]) => `«${name}» shows ${shows.join(' and ')}`);
/* runs inside the page: board 1's topics from the top down, and the average month as the ring draws it, measured against December's bar */
export const ORDER = () => [...document.querySelectorAll('#heat button.lb')].map(n => [n.getBoundingClientRect().top, n.textContent]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
export const MEAN = () => { const ring = document.querySelector('#clock .mean'); if (!ring) return null; const arcs = f => [...document.querySelector(`#clock > g:nth-of-type(12) > path[fill="${f}"]:not([fill-opacity])`).getAttribute('d').matchAll(/A([\d.]+)/g)].map(m => +m[1]), foot = arcs('#F7941D')[1], head = arcs('#CFD6DB')[0]; return +((+ring.getAttribute('r') - foot) / (head - foot)).toFixed(3); };

/* runs inside the page: the window of official figures as a reader sees it (innerText leaves out what is hidden) */
export const WINDOW = () => { const d = document.querySelector('#ctx'), t = n => n.innerText.replace(/\s+/g, ' ').trim(); return { open: d.open, holds: d.contains(document.activeElement), lead: t(d.querySelector('.lead')), groups: [...d.querySelectorAll('h3')].map(t), rows: [...d.querySelectorAll('li')].map(t),
  wide: d.scrollWidth - d.clientWidth, small: [...d.querySelectorAll('*')].filter(n => [...n.childNodes].some(c => c.nodeType === 3 && c.data.trim()) && parseFloat(getComputedStyle(n).fontSize) < 12).length }; };
/* what is wrong in it, a line each. first = the group that must lead, the selected topic's */
export function misshown(is, first = 'منطقة الباحة') {
  const bad = [], want = CONTEXT.filter(r => r.show), hidden = CONTEXT.filter(r => !r.show), fmt = v => v.toLocaleString('en-US');
  if (!is.open || !is.holds) bad.push('it is not open, or does not hold the focus'); if (is.lead !== 'أرقام رسمية مستقلة، لا تُجمع مع أعداد الأحداث.') bad.push(`it begins with «${is.lead}»`); if (is.wide > 0) bad.push(`it scrolls sideways, ${is.wide}px`); if (is.small) bad.push(`${is.small} texts under 12px`);
  if (is.groups[0] !== first || is.groups.length !== new Set(want.map(r => r.topic)).size) bad.push('its groups: ' + is.groups.join()); if (is.rows.length !== want.length) bad.push(`${is.rows.length} figures, not ${want.length}`);
  const left = [...is.rows]; for (const r of want) { const parts = [r.label, r.period, r.source, r.ref, r.note, r.value == null ? '' : fmt(r.value) + (r.unit === '%' ? '%' : ' ' + r.unit)], i = left.findIndex(s => parts.every(p => s.includes(p))); if (i < 0) bad.push(`«${r.label}» (${r.period}) is not there with its value, period and source`); else left.splice(i, 1); }
  for (const r of hidden) if (is.rows.some(s => s.includes(r.label) || s.includes(fmt(r.value) + '%'))) bad.push(`${r.id} is shown`);
  return bad;
}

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
/* what stands on each page of a PDF: the glyphs of its words, in the order in which Chromium draws them. Two pages with the same words read the same */
export const pagesOf = pdf => {
  const s = pdf.toString('latin1'), all = new Map([...s.matchAll(/(?:^|\n)(\d+) 0 obj\n?([\s\S]*?)endobj/g)].map(m => [m[1], { text: m[2], at: m.index + m[0].indexOf(m[2]) }]));
  return [...all.values()].filter(o => /\/Type\s*\/Page\b/.test(o.text)).map(o => {
    const c = all.get(/\/Contents (\d+) 0 R/.exec(o.text)[1]), from = c.at + c.text.indexOf('stream') + 7, own = inflateSync(pdf.subarray(from, from + +/\/Length (\d+)/.exec(c.text)[1])).toString('latin1');
    return { size: /\/MediaBox \[([^\]]+)\]/.exec(o.text)[1], words: [...own.matchAll(/<([0-9A-F]+)>/gi)].map(m => m[1]).join('') };
  });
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
