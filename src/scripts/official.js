/* the official figures for context, in a window of their own: every record of src/data/context.js that may be shown, by topic, the
   selected topic first. They are listed, never charted: figures of two series are not to be read as one line */
import { D, TP } from './core/data.js';
import { st } from './core/state.js';
import { $, el } from './core/dom.js';
import { ltr, nf, runs } from './core/format.js';
import { sheet, show } from './core/sheet.js';
import { CONTEXT } from '../data/context.js';
import { REGION } from '../data/copy.js';

const row = r => {
  const li = el('li'), value = r.value == null ? '' : r.unit === '%' ? ltr(nf(r.value) + '%') : ltr(nf(r.value)) + ' ' + r.unit;
  li.append(el('p', 'fig', `<span>${runs(r.label)}</span>${value && `<b>${value}</b>`}`), el('p', 'src', `<b>${runs(r.period)}</b>، المصدر: ${runs(r.source)}${r.ref && ` (${runs(r.ref)})`}`));
  if (r.note) li.append(el('p', 'more', runs(r.note)));
  return li;
};
function official() {
  const own = st.t || (st.k === 'c' ? 'c' : ''), of = t => CONTEXT.filter(r => r.show && r.topic === t), groups = ['all', ...TP].filter(t => of(t).length).sort((a, b) => (b === own) - (a === own));
  $('#cl').replaceChildren(...groups.flatMap(t => { const ul = el('ul'); ul.append(...of(t).map(row)); return [el('h3', '', t === 'all' ? REGION : D.names[t]), ul]; }));
  show($('#ctx'));
}
export const initOfficial = () => { sheet($('#ctx')); $('#official').onclick = official; };
