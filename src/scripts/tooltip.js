/* the tooltip (#tip sits outside the scaled body: see fit-stage.js) and clickable targets */
import { $ } from './core/dom.js';

export const tip = $('#tip');
/* the tooltip's content: a bold first line, then the detail */
export const tipHtml = (title, body) => `<b>${title}</b>${body}`;
/* Chrome makes an SVG element with a focus listener a Tab stop, so every SVG target below already was one in v1,
   with no name. Each now takes its tooltip's text as its name (a picture), unless it already has one. */
const named = (n, html) => { if (typeof html !== 'string' || n.hasAttribute('aria-label')) return; if (n.namespaceURI.endsWith('svg')) n.setAttribute('role', 'img'); else if (n.tagName !== 'BUTTON') return; n.setAttribute('aria-label', html.replace('</b>', '، ').replace(/<[^>]+>/g, '')); };
/* the last pointer that touched the page: a finger has no hover, so on touch a tap shows the tooltip of a target that
   does nothing else, and it stays until the next tap or scroll; a target with an action (.hit) just acts */
/* over the point, or under it where there is no room above; never past the window's sides */
const place = (x, y) => { const t = tip.getBoundingClientRect(); tip.style.left = Math.max(8, Math.min(innerWidth - t.width - 8, x - t.width / 2)) + 'px'; tip.style.top = (y - t.height - 14 > 0 ? y - t.height - 14 : y + 22) + 'px'; };
let by = '';
const isTouch = ev => (ev.pointerType || by) === 'touch';
export const hov = (n, html, on, off) => {
  named(n, html);
  const show = ev => { tip.innerHTML = typeof html === 'function' ? html() : html; tip.style.display = 'block'; move(ev); on && on(); };
  const move = ev => { const b = n.getBoundingClientRect(); place(ev.clientX ?? b.left + b.width / 2, ev.clientY ?? b.top); };
  const hide = () => { tip.style.display = 'none'; off && off(); };
  const mouse = f => ev => { if (!isTouch(ev)) f(ev); };
  n.addEventListener('pointerenter', mouse(show)); n.addEventListener('pointermove', mouse(move)); n.addEventListener('pointerleave', mouse(hide)); n.addEventListener('focus', mouse(show)); n.addEventListener('blur', hide);
  n.addEventListener('click', ev => { if (by === 'touch' && !n.closest('.hit')) show(ev); });
  return mouse(show); // for a target that holds others with tooltips of their own (map.js)
};
/* a tooltip, as hov() gives it, but not left hanging: the focus that a dialog gives back when the mouse has closed it shows none */
export const hint = (n, html) => { const show = hov(n, html); n.addEventListener('focus', () => { if (!n.matches(':focus-visible,:hover')) tip.style.display = 'none'; }); return show; };
/* a word from the page itself over n, for two seconds and a half; #tip is a status, so it is also read aloud */
let quiet = 0;
export const say = (n, words) => { const b = n.getBoundingClientRect(); clearTimeout(quiet); tip.style.display = 'block'; tip.textContent = words; place(b.left + b.width / 2, b.top); quiet = setTimeout(() => { if (tip.textContent === words) tip.style.display = 'none'; }, 2500); };
/* Keyboard access for a pointer target that had none, as act() gives its own: Tab reaches it (the tooltip shows on
   focus, through hov), and Enter or Space runs f; with no f it is a focusable picture whose label is its tooltip.
   A mouse click focuses it too, as it does act()'s targets, and draws no outline (:focus-visible is keyboard only).
   Preventing that focus would change Chrome's pointer events and move the tooltip, so it is left as it is. */
export const keys = (n, label, f) => { n.setAttribute('tabindex', 0); n.setAttribute('role', f ? 'button' : 'img'); n.setAttribute('aria-label', label.replace(/<[^>]+>/g, '')); if (f) n.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); f(); } }); };
/* Escape dismisses a tooltip that hovering or focus opened (WCAG 1.4.13) */
export const initTooltip = () => {
  const off = () => { if (tip.style.display === 'block') tip.style.display = 'none'; };
  addEventListener('keydown', ev => { by = ''; if (ev.key === 'Escape') off(); }, true);
  addEventListener('pointerdown', ev => { by = ev.pointerType; if (by === 'touch') off(); }, true);
  addEventListener('scroll', () => { if (by === 'touch') off(); }, { passive: true, capture: true });
};
export const act = (n, label, f) => { n.classList.add('hit'); if (n.namespaceURI.endsWith('svg')) { n.setAttribute('tabindex', 0); n.setAttribute('role', 'button'); n.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); f(); } }); } n.setAttribute('aria-label', label.replace(/<[^>]+>/g, '')); n.addEventListener('click', () => { tip.style.display = 'none'; f(); }); };
