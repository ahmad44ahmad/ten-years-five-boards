/* the evidence dialog: the events behind any number, by year when there is more than one, and what sifts them: a search, and the turning
   points alone. Both start afresh at each opening */
import { D } from './core/data.js';
import { $, el, narrow } from './core/dom.js';
import { cnt } from './core/format.js';
import { sheet, show } from './core/sheet.js';
import { FIND, MO, OFFICIAL, SOURCE } from '../data/copy.js';

/* the search reads every word that stands on an event: its text, date, topic, partners, source and badge; and the name of its month, which stands
   there as a number. What is typed in several ways has one spelling: the forms of alef, ta marbuta and ha, alef maqsura and ya, a hamza on ya or on
   waw and the letter that bears it. Vowel marks and the lengthening stroke go, and the digits of
   both keyboards are the same (the last four bits of each are its value) */
const fold = s => s.normalize('NFC').toLowerCase().replace(/[\p{M}\p{Lm}]/gu, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/[ىئ]/g, 'ي').replace(/ؤ/g, 'و').replace(/\p{Nd}/gu, d => d.codePointAt(0) & 15);

const row = e => {
  const li = el('li', e.m ? 'm' : ''), own = +OFFICIAL.includes(e.s); li.append(el('p', '', e.e), el('p', '', [e.w, D.names[e.t], e.m ? 'نقطة فارقة' : '', e.n].filter(Boolean).join(' · ')));
  const p = el('p', '', 'المصدر: '); if (/^https?:/.test(e.u || '')) { const a = el('a'); a.href = e.u; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = e.s; p.append(a); } else p.append(e.s);
  p.append(' ', el('span', own ? 'tag own' : 'tag', SOURCE[own])); li.append(p); return { li, m: e.m, text: fold([...li.children].map(n => n.textContent).join(' ') + ' ' + MO[e.mo - 1]) };
};
/* the list on screen: its years, each with its heading (none for a single year) and its events */
let years = [];
/* on a phone the sheet hangs from the bottom and is as tall as its list. While it is sifted it keeps its height, or the field would sink
   behind the keyboard and the button move from under the finger */
const tall = v => $('#dlg').style.setProperty('--tall', v);
const sift = () => {
  const words = fold($('#dq').value).split(/\s+/).filter(Boolean), only = $('#dm').getAttribute('aria-pressed') === 'true'; let seen = 0, all = 0;
  years.forEach(({ y, h, ol, rows }) => { let n = 0; rows.forEach(r => { const on = (!only || r.m) && words.every(w => r.text.includes(w)); r.li.hidden = !on; n += on; }); ol.hidden = !n; if (h) { h.hidden = !n; h.textContent = y + ': ' + cnt(n); } seen += n; all += rows.length; });
  $('#dc').textContent = !words.length && !only ? '' : seen ? FIND.shown(seen, all) : FIND.none; $('#dlg').scrollTop = 0;
};
export const open = (title, es) => {
  const list = [...es].sort((a, b) => a.iso < b.iso ? -1 : 1), of = [...new Set(list.map(e => e.y))], m = list.filter(e => e.m).length;
  $('#dt').innerHTML = title + ': ' + cnt(es.length);
  years = of.map(y => { const rows = list.filter(e => e.y === y).map(row), ol = el('ol'); ol.append(...rows.map(r => r.li)); return { y, h: of.length > 1 && el('h3'), ol, rows }; });
  $('#dl').replaceChildren(...years.flatMap(({ h, ol }) => h ? [h, ol] : [ol]));
  // one event needs no search; a button that would leave nothing, or everything, is not there
  $('#find').hidden = list.length < 2; $('#dm').hidden = !m || m === list.length; $('#dm').textContent = FIND.points(m); $('#dm').setAttribute('aria-pressed', false); $('#dq').value = ''; tall('auto');
  sift(); show($('#dlg'));
};
export const initEvidence = () => {
  sheet($('#dlg')); const q = $('#dq'), m = $('#dm'); q.placeholder = FIND.find; q.setAttribute('aria-label', FIND.find);
  // as tall as phone.css lets a sheet be
  q.onfocus = () => tall('88vh'); q.oninput = sift;
  // on a phone the keyboard's own search key puts the keyboard away, and the list is seen whole
  q.onkeydown = ev => { if (ev.key === 'Enter' && narrow()) q.blur(); };
  m.onclick = () => { if ($('#dlg').style.getPropertyValue('--tall') === 'auto') tall($('#dlg').offsetHeight + 'px'); m.setAttribute('aria-pressed', m.getAttribute('aria-pressed') !== 'true'); sift(); };
};
