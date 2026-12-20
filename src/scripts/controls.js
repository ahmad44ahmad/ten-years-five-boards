/* navigation, filters, playback and the one render() every change goes through */
import { D, TP, YS } from './core/data.js';
import { st, F, allYears, hooks } from './core/state.js';
import { $, $$, el } from './core/dom.js';
import { sum, nf } from './core/format.js';
import { open } from './evidence.js';
import { B, FT, LENS, LEAD, MO, KINDS, AGES, KPI, ALL_TOPICS, ALL_EVENTS } from '../data/copy.js';
import { decade } from './boards/decade.js';
import { flow } from './boards/flow.js';
import { map, resetSeen } from './boards/map.js';
import { cohort, TH } from './boards/cohorts.js';
import { lens } from './boards/emirate.js';

const DRAW = [decade, flow, map, cohort, lens];
const PLAY = 'تشغيل السنوات', STOP = 'إيقاف', TICK = 1100;
let timer = 0;
const stop = () => { clearInterval(timer); timer = 0; $('#play').textContent = PLAY; };
/* the selection in words, for the lead paragraph and the evidence dialog's title */
const KN = Object.fromEntries(KINDS.slice(1));
const desc = () => [KN[st.k], st.t && D.names[st.t], st.mo && MO[st.mo - 1], st.l && LEAD[st.l], st.y0 === st.y1 ? st.y0 : allYears() ? '' : 'من ' + st.y0 + ' إلى ' + st.y1].filter(Boolean).join('، ') || ALL_EVENTS;
/* each board's KPI figures, from the data; boards 1-3 follow the selection */
const label = (labels, values) => labels.map(([l, o], i) => [values[i], l, o]);
const kpis = es => st.b === 3 ? label(KPI.cohorts, [TH.length, TH.filter(t => t.z >= 2025).length, TH.filter(t => t.z < 2025).length])
  : st.b === 4 ? label(KPI.emirate, [nf(sum(D.xl, 'p')), sum(D.xl, 'v'), sum(D.xl, 'x')])
  : label(KPI.events, [es.length, sum(es, 'm'), sum(es, 'x'), sum(es, 'c')]);

function go(i) { stop(); st.b = i; document.body.dataset.b = i; history.replaceState(null, '', '#' + (i + 1)); render(); }
function render() {
  const b = B[st.b], es = F();
  $('h1').innerHTML = st.b === 1 ? LENS[st.lens].h : b.h; $('.head p').innerHTML = st.b < 3 && desc() !== ALL_EVENTS ? 'العنوان يصف العقد كله، والأرقام الآن لاختيارك: ' + desc() + '.' : b.p; $('.foot').innerHTML = FT[st.b];
  $$('nav button').forEach((n, i) => n.setAttribute('aria-current', i === st.b)); $$('.ctl [data-on]').forEach(n => n.style.display = n.dataset.on.split(' ').includes(String(st.b)) ? '' : 'none');
  const press = (q, f) => $$(q + ' button').forEach(n => n.setAttribute('aria-pressed', f(n.dataset.v)));
  press('.lens', v => v === st.lens); press('.age', v => (v === '1') === st.age); press('.kind', v => v === st.k); press('.yrs', v => +v >= st.y0 && +v <= st.y1); $('.yrs').classList.toggle('all', allYears()); $('#topic').value = st.t;
  $('#list').textContent = 'اعرض الأحداث (' + es.length + ')'; $('#clear').hidden = allYears() && !st.t && st.k === 'all' && !st.mo && !st.l;
  $('.kpi').replaceChildren(...kpis(es).map(([n, l, o]) => el('div', o ? 'o' : '', `<b>${n}</b><span>${l}</span>`)));
  DRAW[st.b]();
}
/* a year button: from the whole decade it picks one year; a second year makes a range; the same year again resets */
function pickYear(y) {
  stop();
  if (allYears()) st.y0 = st.y1 = y;
  else if (st.y0 === st.y1 && st.y0 !== y) { const a = st.y0; st.y0 = Math.min(a, y); st.y1 = Math.max(a, y); }
  else if (st.y0 === y && st.y1 === y) { st.y0 = 2016; st.y1 = 2026; }
  else st.y0 = st.y1 = y;
  render();
}
function play() {
  if (timer) return stop();
  st.y0 = 2016; st.y1 = 2016; resetSeen(); render(); $('#play').textContent = STOP;
  timer = setInterval(() => { if (st.y1 >= 2026) return stop(); st.y1++; render(); }, TICK);
}

export function initControls() {
  hooks.render = render;
  $('nav').append(...B.map((b, i) => { const n = el('button', '', b.n); n.setAttribute('aria-controls', 'b' + i); n.onclick = () => go(i); return n; }));
  $$('.board').forEach((s, i) => s.setAttribute('aria-label', B[i].n));
  const seg = (q, items, f) => $(q).append(...items.map(([v, l]) => { const b = el('button', '', l); b.dataset.v = v; b.onclick = () => f(v); return b; }));
  seg('.lens', Object.entries(LENS).map(([k, v]) => [k, v.n]), v => { st.lens = v; render(); });
  seg('.age', AGES, v => { st.age = v === '1'; render(); });
  seg('.yrs', YS.map(y => [y, String(y)]), pickYear);
  seg('.kind', KINDS, v => { st.k = v; render(); });
  $('#topic').append(...[['', ALL_TOPICS], ...TP.map(t => [t, D.names[t]])].map(([v, l]) => new Option(l, v))); $('#topic').onchange = ev => { st.t = ev.target.value; render(); };
  $('#list').onclick = () => open(desc(), F());
  $('#clear').onclick = () => { stop(); Object.assign(st, { y0: 2016, y1: 2026, t: '', k: 'all', mo: 0, l: '' }); render(); };
  $('#play').onclick = play;
  // arrows move between boards (in RTL, left is next); not while the dialog or a select has the keys
  addEventListener('keydown', ev => { if ($('#dlg').open || /SELECT|INPUT/.test(ev.target.tagName)) return; const d = { ArrowLeft: 1, ArrowRight: -1 }[ev.key]; if (d && B[st.b + d]) go(st.b + d); });
  // the stage's size changes with the frame (and with portrait/landscape): redraw the board on screen once a frame
  let rs = 0; new ResizeObserver(() => { cancelAnimationFrame(rs); rs = requestAnimationFrame(() => DRAW[st.b]()); }).observe($('.stage'));
  // the first draw waits for the fonts, so every measured label has its final width; #2 .. #5 opens that board
  document.fonts.ready.then(() => go(Math.min(4, Math.max(0, (parseInt(location.hash.slice(1)) || 1) - 1))));
}
