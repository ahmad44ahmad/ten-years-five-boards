/* navigation, filters, playback and the one render() every change goes through */
import { D, TP, YS } from './core/data.js';
import { st, F, allYears, hooks } from './core/state.js';
import { $, $$, el, narrow } from './core/dom.js';
import { sum, nf, cnt } from './core/format.js';
import { frame, whenSeen } from './core/frame.js';
import { open } from './evidence.js';
import { chosen, readLink, copyLink } from './share.js';
import { aim, initPrint } from './print.js';
import { B, FT, LENS, LEAD, MO, KINDS, AGES, KPI, READS, NPO_LEAD, ALL_TOPICS, ALL_EVENTS, NEXT } from '../data/copy.js';
import { decade } from './boards/decade.js';
import { flow, unpin, unpinned } from './boards/flow.js';
import { map, resetSeen } from './boards/map.js';
import { cohort, TH } from './boards/cohorts.js';
import { lens } from './boards/emirate.js';

const DRAW = [decade, flow, map, cohort, lens];
const PLAY = 'تشغيل السنوات', STOP = 'إيقاف', TICK = 1100;
let timer = 0;
/* on a phone: wait calls off a start that waits for the page to arrive; unwatch ends the watch for the opening */
let wait = null, unwatch = null;
const stop = () => { clearInterval(timer); timer = 0; wait?.(); wait = null; st.run = false; $('#play').textContent = PLAY; $('#play').classList.remove('run'); $('.kpi').removeAttribute('aria-busy'); };
/* the whole decade, nothing chosen. «Clear» leaves each board's own way of reading as it is; a link starts from what the page opens with */
const whole = () => Object.assign(st, { grow: false, y0: 2016, y1: 2026, t: '', k: 'all', mo: 0, l: '' });
const READING = (({ lens, read, age, yr }) => ({ lens, read, age, yr }))(st);
/* the selection in words, for the lead paragraph and the evidence dialog's title */
const KN = Object.fromEntries(KINDS.slice(1));
const desc = () => [KN[st.k], st.t && D.names[st.t], st.mo && MO[st.mo - 1], st.l && LEAD[st.l], st.y0 === st.y1 ? st.y0 : allYears() ? '' : 'من ' + st.y0 + ' إلى ' + st.y1].filter(Boolean).join('، ') || ALL_EVENTS;
/* each board's KPI figures, from the data; boards 1-3 follow the selection */
const label = (labels, values) => labels.map(([l, o], i) => [values[i], l, o]);
const kpis = es => st.b === 3 ? label(KPI.cohorts, [TH.length, TH.filter(t => t.z >= 2025).length, TH.filter(t => t.z < 2025).length])
  : st.b === 4 ? label(KPI.emirate, [nf(sum(D.xl, 'p')), sum(D.xl, 'v'), sum(D.xl, 'x')])
  : label(KPI.events, [es.length, sum(es, 'm'), sum(es, 'x'), sum(es, 'c')]);

/* The phone view (html without the class "fit") lays the same controls out for a thumb. Its extra parts exist only
   there: the dock, fixed to the bottom, takes the play button, the years, "clear" and "copy the link" out of the filter
   bar and says what is selected; a last button leads to the next board. */
let dock = null, next = null, home = [];
function phone() {
  if (narrow() === !!dock) return;
  if (dock) { home.forEach(([n, before]) => $('.ctl').insertBefore(n, before)); dock.remove(); next.remove(); dock = next = null; $$('.yrs button').forEach(n => n.removeAttribute('style')); tabs(b => b.n); return; }
  dock = el('div', 'dock', '<div class="sel" hidden><button class="now"></button></div><div class="time"></div>');
  // each control with the node it goes back in front of (the space after it, which never moves)
  home = ['#clear', '#copy', '.yrs', '#play'].map(q => [$(q), $(q).nextSibling]);
  dock.querySelector('.sel').append($('#copy'), $('#clear')); dock.querySelector('.time').append($('#play'), $('.yrs'));
  dock.querySelector('.now').onclick = () => open(desc(), F());
  next = el('button', 'next'); next.onclick = () => go((st.b + 1) % B.length);
  $('.stage').after(next); $('.foot').after(dock);
  tabs(b => b.n.replace(/ (?=\S+$)/, ' <br>'));
}
const tabs = f => $$('nav button').forEach((n, i) => { n.innerHTML = f(B[i]); });
function phoneRender(es) {
  dock.hidden = st.b > 2;
  const now = dock.querySelector('.now'); now.innerHTML = `<b>${cnt(es.length)}</b><span>${desc()}</span>`; now.disabled = !es.length;
  // the years' bars: the events of each year under the other filters, on one scale
  const by = YS.map(y => F('y').filter(e => e.y === y).length), mx = Math.max(1, ...by);
  $$('.yrs button').forEach((n, i) => n.setAttribute('style', '--h:' + (by[i] / mx).toFixed(3)));
  next.innerHTML = `<span>${st.b < B.length - 1 ? NEXT.next : NEXT.first}</span><b>${B[(st.b + 1) % B.length].n}</b>`;
}

function go(i) {
  // left while its years play, a board gives the decade back: the next one would show the years so far as if they had been chosen. What the reader has
  // held stays, and the board's own tab only holds it
  if (st.run && i !== st.b) Object.assign(st, { grow: false, y0: 2016, y1: 2026 });
  stop(); st.b = i; document.body.dataset.b = i; history.replaceState(null, '', '#' + (i + 1)); render();
  // on a phone a new board starts at its headline, under the tabs that stay in view
  if (narrow()) scrollTo(0, Math.min(scrollY, $('.top').offsetHeight - $('nav').offsetHeight));
}
/* the headline numbers. On boards 1-3 each is a button that keeps its own events alone, and the same one again brings the rest
   back. Made anew only for a board with other numbers: the one in focus keeps it, and a click that meets a step of the
   years is not lost */
let shape = '';
function numbers(es) {
  const rows = kpis(es), tap = st.b < 3, now = tap + rows.map(r => r[1]).join();
  if (now !== shape) {
    shape = now;
    $('.kpi').replaceChildren(...rows.map(([, l, o], i) => {
      const d = el(tap ? 'button' : 'div', o ? 'o' : '', `<b></b><span>${l}</span>`), k = KINDS[i][0];
      d.setAttribute('aria-atomic', true); if (tap) d.onclick = () => { st.k = st.k === k ? 'all' : k; render(); };
      return d; }));
  }
  rows.forEach(([n], i) => { const d = $('.kpi').children[i], b = d.firstChild; if (b.textContent !== String(n)) b.textContent = n; if (tap) d.setAttribute('aria-pressed', st.k === KINDS[i][0]); });
}
/* what says that something is selected: the lead paragraph, "clear", "copy the link" and the dock's line. On its own because
   the years, once played to their end, need no whole render() but may leave a topic chosen */
function marks() {
  const still = st.run && !st.b; // board 1 while it plays: nobody has selected anything
  $('.head p').innerHTML = !narrow() && !still && st.b < 3 && desc() !== ALL_EVENTS ? 'العنوان يصف العقد كله، والأرقام الآن لاختيارك: ' + desc() + '.' : !narrow() && st.b === 2 && st.read === 'npo' ? NPO_LEAD : B[st.b].p;
  $('#clear').hidden = still || !chosen(); $('#copy').hidden = st.run || !chosen(); if (dock) dock.querySelector('.sel').hidden = st.run || !chosen();
}
/* the size a board was drawn at. In the column only the width counts, for the height is the drawing's own; and the drawing's width, which a low window
   cuts down */
let size = ''; const column = () => 'w' + $('.stage').getBoundingClientRect().width + '/' + $(`#b${st.b} .draw`).getBoundingClientRect().width;
function render() {
  phone();
  const b = B[st.b], es = F();
  $('h1').innerHTML = st.b === 1 ? LENS[st.lens].h : b.h; $('.foot').innerHTML = FT[st.b];
  $$('nav button').forEach((n, i) => n.setAttribute('aria-current', i === st.b)); $$('[data-on]').forEach(n => n.style.display = n.dataset.on.split(' ').includes(String(st.b)) ? '' : 'none');
  const press = (q, f) => $$(q + ' button').forEach(n => n.setAttribute('aria-pressed', f(n.dataset.v)));
  press('.lens', v => v === st.lens); press('#read', v => v === st.read); press('.age', v => (v === '1') === st.age); press('.kind', v => v === st.k); press('.yrs', v => +v >= st.y0 && +v <= st.y1); $('.yrs').classList.toggle('all', allYears()); $('#topic').value = st.t;
  $('#list').textContent = 'اعرض الأحداث (' + es.length + ')'; $('#list').disabled = !es.length;
  numbers(es); marks(); if (narrow()) phoneRender(es);
  DRAW[st.b](); aim(); if (narrow()) size = column(); // or each board, with a drawing of its own width, would be drawn twice when it comes up
}
/* the five boards drawn in turn for the printer, each handed over as it stands on the stage, then the reader's own again. The address stays */
const each = take => { stop(); const own = st.b, show = i => { st.b = i; document.body.dataset.b = i; render(); }; try { unpinned(() => B.forEach((_, i) => { show(i); take(i); })); } finally { show(own); } };
/* a year button: from the whole decade it picks one year; a second year makes a range; the same year again resets */
function pickYear(y) {
  taken(); stop(); st.grow = false;
  if (allYears()) st.y0 = st.y1 = y;
  else if (st.y0 === st.y1 && st.y0 !== y) { const a = st.y0; st.y0 = Math.min(a, y); st.y1 = Math.max(a, y); }
  else if (st.y0 === y && st.y1 === y) { st.y0 = 2016; st.y1 = 2026; }
  else st.y0 = st.y1 = y;
  render();
}
/* a finger or the mouse drawn along the years picks that period; from an end of the chosen period it moves that end */
function dragYears() {
  const bar = $('.yrs'); let from = 0, moved = false;
  const at = x => { const r = $$('.yrs button').map(n => n.getBoundingClientRect()), i = r.findIndex(q => x >= q.left && x < q.right); return i >= 0 ? 2016 + i : x >= r[0].right ? 2016 : x < r[10].left ? 2026 : 0; };
  bar.addEventListener('pointerdown', ev => { if (ev.button) return; moved = false; from = at(ev.clientX); });
  addEventListener('pointermove', ev => {
    if (ev.pointerType === 'mouse' && !ev.buttons) from = 0; // released outside the window
    if (!from) return;
    const y = at(ev.clientX); if (!y || (!moved && y === from)) return;
    if (!moved) { moved = true; taken(); stop(); st.grow = false; if (!allYears() && st.y0 !== st.y1) from = from === st.y0 ? st.y1 : from === st.y1 ? st.y0 : from; }
    const a = Math.min(from, y), b = Math.max(from, y); if (a !== st.y0 || b !== st.y1) { st.y0 = a; st.y1 = b; render(); }
  });
  const end = () => { from = 0; }; addEventListener('pointerup', end); addEventListener('pointercancel', end);
  // a drag that is choosing years is not a scroll: left to the browser, it may glide on and swallow the next tap
  bar.addEventListener('touchmove', ev => { if (moved && ev.cancelable) ev.preventDefault(); }, { passive: false });
  // a drag that ends on the button it began on is still a drag, not a click
  bar.addEventListener('click', ev => { if (moved) { ev.stopPropagation(); moved = false; } }, true);
}
/* the years one by one, each added to the ones before it: on board 1 a ring of the clock, on board 3 the places' dots.
   Held part way it goes on from there; from the end, once the board was left while they played, or from a chosen period, it starts again at 2016. */
/* by = the press that asked for it; the opening has none, and never moves the page under a finger that is scrolling it */
const FRAME = { 0: { card: '#b0>.card', draw: '#clock', lean: .5 /* the first year is the ring in the middle */ }, 2: { card: '#b2>.draw', lean: .5 } };
function play(by, tick = TICK) {
  if (by) taken();
  if (timer || wait) { stop(); render(); return; }
  if (st.b === 2) st.read = 'n'; // the years are years of events
  if (st.grow && !allYears()) st.y1++; else { st.y0 = 2016; st.y1 = 2016; resetSeen(); }
  // aria-busy: a screen reader is told the numbers once the years stop, not at every step
  st.grow = st.run = true; render(); $('#play').textContent = STOP; $('#play').classList.toggle('run', narrow()); $('.kpi').setAttribute('aria-busy', 'true');
  const run = () => { wait = null; timer = setInterval(() => { if (st.y1 >= 2026) { stop(); if (!st.b) DRAW[0](); /* what the clock leaves out while they play comes back */ return marks(); } st.y1++; render(); }, tick); };
  // on a phone the first year is drawn at once, then the chart is brought between the tabs and the dock, then the years go on
  if (by && narrow()) wait = frame(FRAME[st.b], run); else run();
}
/* The first visit opens on the clock drawing itself, ring by ring, in about four seconds: it shows that a ring is a year
   and that the page moves. Once per visit; never with reduced motion; the first tap, click or key ends it. On a phone it
   waits, the whole decade drawn, until the clock has been scrolled into view, and is dropped if the reader has played or
   picked the years before that. */
const INTRO = 'ten-years-intro';
const spent = () => { try { sessionStorage.setItem(INTRO, 1); } catch { /* a private window may refuse: the button must still work */ } };
const taken = () => { if (!unwatch) return; unwatch(); unwatch = null; spent(); };
function intro() {
  const slim = narrow();
  try { if (sessionStorage.getItem(INTRO)) return; if (!slim || st.b) sessionStorage.setItem(INTRO, 1); } catch { return; }
  if (st.b || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  if (slim) unwatch = whenSeen('#clock', .7, () => { if (desc() !== ALL_EVENTS) return false; taken(); opening(); return true; });
  else opening();
}
function opening() {
  play(null, 340);
  const end = ev => {
    if (narrow() && ev.type === 'click' && !ev.target.closest('button,select,a,svg')) return; // a touch on the text is not an order
    removeEventListener('click', end, true); removeEventListener('keydown', end, true); removeEventListener('pointermove', drag, true);
    if (timer && !ev.target.closest?.('#play')) { stop(); st.grow = false; st.y1 = 2026; render(); }
  }, drag = ev => {
    if (!ev.buttons || !ev.target.closest?.('.yrs')) return;
    if (narrow()) { const r = ev.target.closest('button')?.getBoundingClientRect(); if (!r || ev.clientX >= r.left && ev.clientX < r.right) return; } // a finger that scrolls from there picks no year
    end(ev);
  };
  addEventListener('click', end, true); addEventListener('keydown', end, true); addEventListener('pointermove', drag, true);
}

export function initControls() {
  hooks.render = render;
  $('nav').append(...B.map((b, i) => { const n = el('button', '', b.n); n.setAttribute('aria-controls', 'b' + i); n.onclick = () => go(i); return n; }));
  $$('.board').forEach((s, i) => s.setAttribute('aria-label', B[i].n));
  const seg = (q, items, f) => $(q).append(...items.map(([v, l]) => { const b = el('button', '', l); b.dataset.v = v; b.onclick = () => f(v); return b; }));
  seg('.lens', Object.entries(LENS).map(([k, v]) => [k, v.n]), v => { st.lens = v; render(); });
  seg('#read', READS, v => { stop(); st.read = v; render(); });
  seg('.age', AGES, v => { st.age = v === '1'; render(); });
  seg('.yrs', YS.map(y => [y, String(y)]), pickYear);
  seg('.kind', KINDS, v => { st.k = v; render(); });
  $('#topic').append(...[['', ALL_TOPICS], ...TP.map(t => [t, D.names[t]])].map(([v, l]) => new Option(l, v))); $('#topic').onchange = ev => { st.t = ev.target.value; render(); };
  $('#list').onclick = () => open(desc(), F());
  $('#clear').onclick = () => { stop(); whole(); render(); };
  $('#copy').onclick = copyLink; $('#play').onclick = play; dragYears(); initPrint(each);
  // a link opened in this very tab: only the part after # is new, and nothing is loaded. go() puts the board's own address back without another such event
  addEventListener('hashchange', () => { taken(); stop(); whole(); Object.assign(st, READING); unpin(); go(readLink()); });
  // arrows move between boards (in RTL, left is next); not while a dialog or a select has the keys
  addEventListener('keydown', ev => { if ($('dialog[open]') || /SELECT|INPUT/.test(ev.target.tagName)) return; const d = { ArrowLeft: 1, ArrowRight: -1 }[ev.key]; if (d && B[st.b + d]) go(st.b + d); });
  // printed from a phone or a narrow window: fit-stage.js puts the stage up for the paper, and the boards are drawn for it; then the column is
  // back, where the reader was. Its listener came first
  let was = [0]; addEventListener('beforeprint', () => { was = [scrollY, document.activeElement]; });
  matchMedia('print').addEventListener('change', ev => { if (narrow() === !!dock) return; render(); if (!ev.matches) { was[1]?.focus({ preventScroll: true }); scrollTo(0, was[0]); } });
  // the stage's size changes with the frame (and with portrait/landscape): redraw the board on screen once a frame
  let rs = 0; const watch = new ResizeObserver(([{ contentRect: r }]) => { const now = narrow() ? column() : r.width + 'x' + r.height; if (now === size) return; size = now; cancelAnimationFrame(rs); rs = requestAnimationFrame(() => narrow() === !!dock ? DRAW[st.b]() : render()); });
  // the stage is watched only from the first draw on: a draw inside the observer's own frame is an error in the console
  // the first draw waits for the fonts, so every measured label has its final width; #2 .. #5 opens that board, and a link
  // may bring a selection with it (share.js): the opening, which starts the years from 2016, would wipe it out
  document.fonts.ready.then(() => { const b = readLink(); if (chosen()) spent(); go(b); }).then(() => { watch.observe($('.stage')); intro(); });
}
