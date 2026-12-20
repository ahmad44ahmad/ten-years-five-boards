/* the tooltip (#tip sits outside the scaled body: see fit-stage.js) and clickable targets */
import { $ } from './core/dom.js';

export const tip = $('#tip');
/* the tooltip's content: a bold first line, then the detail */
export const tipHtml = (title, body) => `<b>${title}</b>${body}`;
/* Chrome makes an SVG element with a focus listener a Tab stop, so every SVG target below already was one in v1,
   with no name. Each now takes its tooltip's text as its name (a picture), unless it already has one. */
const named = (n, html) => { if (typeof html !== 'string' || n.hasAttribute('aria-label')) return; if (n.namespaceURI.endsWith('svg')) n.setAttribute('role', 'img'); else if (n.tagName !== 'BUTTON') return; n.setAttribute('aria-label', html.replace('</b>', '، ').replace(/<[^>]+>/g, '')); };
export const hov = (n, html, on, off) => {
  named(n, html);
  const show = ev => { tip.innerHTML = typeof html === 'function' ? html() : html; tip.style.display = 'block'; move(ev); on && on(); };
  const move = ev => { const b = n.getBoundingClientRect(), x = ev.clientX ?? b.left + b.width / 2, y = ev.clientY ?? b.top, t = tip.getBoundingClientRect(); tip.style.left = Math.max(8, Math.min(innerWidth - t.width - 8, x - t.width / 2)) + 'px'; tip.style.top = (y - t.height - 14 > 0 ? y - t.height - 14 : y + 22) + 'px'; };
  const hide = () => { tip.style.display = 'none'; off && off(); };
  n.addEventListener('pointerenter', show); n.addEventListener('pointermove', move); n.addEventListener('pointerleave', hide); n.addEventListener('focus', show); n.addEventListener('blur', hide);
};
/* Keyboard access for a pointer target that had none, as act() gives its own: Tab reaches it (the tooltip shows on
   focus, through hov), and Enter or Space runs f; with no f it is a focusable picture whose label is its tooltip.
   A mouse click focuses it too, as it does act()'s targets, and draws no outline (:focus-visible is keyboard only).
   Preventing that focus would change Chrome's pointer events and move the tooltip, so it is left as it is. */
export const keys = (n, label, f) => { n.setAttribute('tabindex', 0); n.setAttribute('role', f ? 'button' : 'img'); n.setAttribute('aria-label', label.replace(/<[^>]+>/g, '')); if (f) n.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); f(); } }); };
/* Escape dismisses a tooltip that hovering or focus opened (WCAG 1.4.13) */
export const initTooltip = () => addEventListener('keydown', ev => { if (ev.key === 'Escape' && tip.style.display === 'block') tip.style.display = 'none'; });
export const act = (n, label, f) => { n.classList.add('hit'); if (n.namespaceURI.endsWith('svg')) { n.setAttribute('tabindex', 0); n.setAttribute('role', 'button'); n.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); f(); } }); } n.setAttribute('aria-label', label.replace(/<[^>]+>/g, '')); n.addEventListener('click', () => { tip.style.display = 'none'; f(); }); };
