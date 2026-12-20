/* navigation, filters, playback and the one render() every change goes through */
import { D, TP, YS } from './core/data.js';
import { st, F, hooks } from './core/state.js';
import { $, $$, el } from './core/dom.js';
import { sum } from './core/format.js';
import { open } from './evidence.js';
import { B, FT, LENS, LEAD, MO } from '../data/copy.js';
import { decade } from './boards/decade.js';
import { flow } from './boards/flow.js';
import { map, resetSeen } from './boards/map.js';
import { cohort } from './boards/cohorts.js';
import { lens } from './boards/emirate.js';

const DRAW = [decade, flow, map, cohort, lens];
let timer = 0;
const stop = () => { clearInterval(timer); timer = 0; $('#play').textContent = 'تشغيل السنوات'; };
const KN = { m: 'نقاط فارقة', x: 'التقاء الإمارة بالوزارة', c: 'تخص المركز' }, desc = () => [KN[st.k], st.t && D.names[st.t], st.mo && MO[st.mo - 1], st.l && LEAD[st.l], st.y0 === st.y1 ? st.y0 : st.y0 === 2016 && st.y1 === 2026 ? '' : 'من ' + st.y0 + ' إلى ' + st.y1].filter(Boolean).join('، ') || 'كل أحداث القطاع';

function go(i) { stop(); st.b = i; document.body.dataset.b = i; history.replaceState(null, '', '#' + (i + 1)); render(); }
function render() {
  const b = B[st.b], es = F();
  $('h1').innerHTML = st.b === 1 ? LENS[st.lens].h : b.h; $('.head p').innerHTML = st.b < 3 && desc() !== 'كل أحداث القطاع' ? 'العنوان يصف العقد كله، والأرقام الآن لاختيارك: ' + desc() + '.' : b.p; $('.foot').innerHTML = FT[st.b];
  $$('nav button').forEach((n, i) => n.setAttribute('aria-current', i === st.b)); $$('.ctl [data-on]').forEach(n => n.style.display = n.dataset.on.split(' ').includes(String(st.b)) ? '' : 'none');
  const press = (q, f) => $$(q + ' button').forEach(n => n.setAttribute('aria-pressed', f(n.dataset.v)));
  press('.lens', v => v === st.lens); press('.age', v => (v === '1') === st.age); press('.kind', v => v === st.k); press('.yrs', v => +v >= st.y0 && +v <= st.y1); $('.yrs').classList.toggle('all', st.y0 === 2016 && st.y1 === 2026); $('#topic').value = st.t;
  $('#list').textContent = 'اعرض الأحداث (' + es.length + ')'; $('#clear').hidden = st.y0 === 2016 && st.y1 === 2026 && !st.t && st.k === 'all' && !st.mo && !st.l;
  const K = st.b === 3 ? [[21, 'برنامجاً وشراكة'], [14, 'ظهرت في 2025 أو 2026'], [7, 'لم تظهر بعد 2024']] : st.b === 4 ? [['3,398', 'منشوراً مفحوصاً'], [173, 'حدثاً موثقاً'], [59, 'تقاطعاً مع الوزارة', 1]] : [[es.length, 'أحداث معروضة'], [sum(es, 'm'), 'نقاط فارقة', 1], [sum(es, 'x'), 'التقاء إمارة ووزارة'], [sum(es, 'c'), 'تخص مركز التأهيل']];
  $('.kpi').replaceChildren(...K.map(([n, l, o]) => el('div', o ? 'o' : '', `<b>${n}</b><span>${l}</span>`)));
  DRAW[st.b]();
}

export function initControls() {
  hooks.render = render;
  $('nav').append(...B.map((b, i) => { const n = el('button', '', b.n); n.onclick = () => go(i); return n; }));
  const seg = (q, items, f) => $(q).append(...items.map(([v, l]) => { const b = el('button', '', l); b.dataset.v = v; b.onclick = () => f(v); return b; }));
  seg('.lens', Object.entries(LENS).map(([k, v]) => [k, v.n]), v => { st.lens = v; render(); });
  seg('.age', [['0', 'بالسنة الميلادية'], ['1', 'بعمر البرنامج']], v => { st.age = v === '1'; render(); });
  seg('.yrs', YS.map(y => [y, String(y)]), y => { stop(); const full = st.y0 === 2016 && st.y1 === 2026; if (full) st.y0 = st.y1 = y; else if (st.y0 === st.y1 && st.y0 !== y) { const a = st.y0; st.y0 = Math.min(a, y); st.y1 = Math.max(a, y); } else if (st.y0 === y && st.y1 === y) { st.y0 = 2016; st.y1 = 2026; } else st.y0 = st.y1 = y; render(); });
  seg('.kind', [['all', 'كل الأحداث'], ['m', 'نقاط فارقة'], ['x', 'التقاء الإمارة بالوزارة'], ['c', 'تخص المركز']], v => { st.k = v; render(); });
  $('#topic').append(...[['', 'كل الموضوعات'], ...TP.map(t => [t, D.names[t]])].map(([v, l]) => new Option(l, v))); $('#topic').onchange = ev => { st.t = ev.target.value; render(); };
  $('#list').onclick = () => open(desc(), F());
  $('#clear').onclick = () => { stop(); Object.assign(st, { y0: 2016, y1: 2026, t: '', k: 'all', mo: 0, l: '' }); render(); };
  $('#play').onclick = () => { if (timer) return stop(); st.y0 = 2016; st.y1 = 2016; resetSeen(); render(); $('#play').textContent = 'إيقاف'; timer = setInterval(() => { if (st.y1 >= 2026) return stop(); st.y1++; render(); }, 1100); };
  addEventListener('keydown', ev => { if ($('#dlg').open || /SELECT|INPUT/.test(ev.target.tagName)) return; const d = { ArrowLeft: 1, ArrowRight: -1 }[ev.key]; if (d && B[st.b + d]) go(st.b + d); });
  let rs = 0; new ResizeObserver(() => { cancelAnimationFrame(rs); rs = requestAnimationFrame(() => DRAW[st.b]()); }).observe($('.stage'));
  document.fonts.ready.then(() => go(Math.min(4, Math.max(0, (parseInt(location.hash.slice(1)) || 1) - 1))));
}
