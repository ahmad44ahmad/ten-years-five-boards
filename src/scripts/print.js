/* the five boards on five pages. The headline, the numbers and the footer are one set that all the boards share, so to show the five
   sections is not enough: each board is drawn in its turn, and what then stands on the stage is copied into a page of its own (.sheets in
   media.css). Ctrl+P knows nothing of this and prints the board on screen, as it always did */
import { $, el } from './core/dom.js';
import { framed, shareUrl } from './core/copy.js';
import { selection } from './share.js';
import { PRINT } from '../data/copy.js';

const root = document.documentElement;
let sheets = null, link = null;
const clear = () => { sheets?.remove(); sheets = null; root.classList.remove('print-all'); };
const sheet = i => {
  const a = el('article'); a.dataset.b = i; a.append(...['.top', '.head', '.ctl', '.stage', '.foot'].map(q => $(q).cloneNode(true)));
  a.querySelectorAll('.board').forEach(s => { if (s.id !== 'b' + i) s.remove(); });
  // a clip is found by its id, and the page has one of that name, hidden with the page: the copy's own needs another
  a.querySelectorAll('clipPath').forEach(c => { const own = c.id + '-' + i; a.querySelectorAll(`[clip-path="url(#${c.id})"]`).forEach(n => n.setAttribute('clip-path', `url(#${own})`)); c.id = own; });
  return a;
};
/* in a frame the link leads to what is on screen: render() aims it anew after every change */
export const aim = () => { if (link) link.href = shareUrl(selection()); };
/* each(take) draws the boards in turn, hands every one over, and puts the reader's own back (controls.js). The copies come in only after that:
   the page's scripts ask the whole document for its buttons, and would change them too */
export function initPrint(each) {
  // inside a frame, as on Google Sites, print() may be refused without a word: there it is a link to the published page
  const b = framed() ? link = el('a', 'print', PRINT.open) : el('button', 'print', PRINT.all); b.id = 'print';
  if (link) { link.target = '_blank'; link.rel = 'noopener'; }
  else b.onclick = () => { clear(); const all = el('div', 'sheets'); each(i => all.append(sheet(i))); root.append(sheets = all); root.classList.add('print-all'); window.print(); };
  $('nav').before(b);
}
// taken away when the printing is over; and, should a browser not say so, at the next press or key
addEventListener('afterprint', clear); ['pointerdown', 'keydown'].forEach(t => addEventListener(t, clear, true));
