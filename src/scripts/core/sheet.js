/* the page's dialogs: a panel at the side on the laptop; on a phone a sheet from the bottom, which the back gesture closes instead
   of leaving the page: the open sheet is a history entry. The browser itself gives the focus back to what opened it */
import { $, narrow } from './dom.js';

/* once for each dialog: its button, a click beside it, and the history entry given back however it closes */
export const sheet = d => {
  d.addEventListener('close', () => { if (history.state?.sheet) history.back(); });
  d.querySelector('header button').onclick = () => d.close(); d.onclick = ev => { if (ev.target === d) d.close(); };
};
export const show = d => {
  d.showModal(); d.scrollTop = 0;
  if (narrow()) { try { history.pushState({ sheet: 1 }, ''); } catch { /* it still opens; Back then leaves the page */ } const h = d.querySelector('h2'); h.tabIndex = -1; h.focus(); }
};
addEventListener('popstate', () => $('dialog[open]')?.close());
