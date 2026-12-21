/* the evidence dialog: the events behind any number */
import { D } from './core/data.js';
import { $, el, narrow } from './core/dom.js';
import { cnt } from './core/format.js';

export const open = (title, es) => {
  $('#dt').innerHTML = title + ': ' + cnt(es.length);
  $('#dl').replaceChildren(...[...es].sort((a, b) => a.iso < b.iso ? -1 : 1).map(e => {
    const li = el('li', e.m ? 'm' : ''); li.append(el('p', '', e.e), el('p', '', [e.w, D.names[e.t], e.m ? 'نقطة فارقة' : '', e.n].filter(Boolean).join(' · ')));
    const p = el('p', '', 'المصدر: '); if (/^https?:/.test(e.u || '')) { const a = el('a'); a.href = e.u; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = e.s; p.append(a); } else p.append(e.s); li.append(p); return li; }));
  $('#dlg').showModal(); $('#dlg').scrollTop = 0;
  // on a phone the back gesture closes the sheet instead of leaving the page: the open sheet is a history entry
  if (narrow()) { try { history.pushState({ sheet: 1 }, ''); } catch {} $('#dt').tabIndex = -1; $('#dt').focus(); }
};
export const initEvidence = () => {
  $('#dlg').addEventListener('close', () => { if (history.state?.sheet) history.back(); });
  addEventListener('popstate', () => { if ($('#dlg').open) $('#dlg').close(); });
  $('#dx').onclick = () => $('#dlg').close(); $('#dlg').onclick = ev => { if (ev.target.id === 'dlg') $('#dlg').close(); }; };
