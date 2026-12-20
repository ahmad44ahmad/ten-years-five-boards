/* the tooltip (#tip sits outside the scaled body: see fit-stage.js) and clickable targets */
import { $ } from './core/dom.js';

export const tip = $('#tip');
/* the tooltip's content: a bold first line, then the detail */
export const tipHtml = (title, body) => `<b>${title}</b>${body}`;
export const hov = (n, html, on, off) => {
  const show = ev => { tip.innerHTML = typeof html === 'function' ? html() : html; tip.style.display = 'block'; move(ev); on && on(); };
  const move = ev => { const b = n.getBoundingClientRect(), x = ev.clientX ?? b.left + b.width / 2, y = ev.clientY ?? b.top, t = tip.getBoundingClientRect(); tip.style.left = Math.max(8, Math.min(innerWidth - t.width - 8, x - t.width / 2)) + 'px'; tip.style.top = (y - t.height - 14 > 0 ? y - t.height - 14 : y + 22) + 'px'; };
  const hide = () => { tip.style.display = 'none'; off && off(); };
  n.addEventListener('pointerenter', show); n.addEventListener('pointermove', move); n.addEventListener('pointerleave', hide); n.addEventListener('focus', show); n.addEventListener('blur', hide);
};
export const act = (n, label, f) => { n.classList.add('hit'); if (n.namespaceURI.endsWith('svg')) { n.setAttribute('tabindex', 0); n.setAttribute('role', 'button'); n.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); f(); } }); } n.setAttribute('aria-label', label.replace(/<[^>]+>/g, '')); n.addEventListener('click', () => { tip.style.display = 'none'; f(); }); };
