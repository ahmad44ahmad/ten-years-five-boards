/* DOM and SVG helpers */
/* the phone view: fit-stage.js drops the class "fit" where the page scrolls instead of scaling */
export const narrow = () => !document.documentElement.classList.contains('fit');
export const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
export const R = () => parseFloat(getComputedStyle(document.documentElement).fontSize);
export const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
export const S = (p, tag, a, text) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in a) n.setAttribute(k, a[k]); if (text != null) n.textContent = text; p.append(n); return n; };
/* text: rtl words or ltr numbers; at = which side of x the text sits on */
export const T = (p, x, y, text, o = {}) => { const num = /^[\d,.%+()\s]+$/.test(text), d = num ? 'ltr' : 'rtl', at = o.at || 'mid';
  const anchor = at === 'mid' ? 'middle' : (at === 'left') === (d === 'rtl') ? 'start' : 'end';
  return S(p, 'text', { x, y, direction: d, 'text-anchor': anchor, 'dominant-baseline': 'central', 'font-size': o.s || Math.max(13, .9 * R()), 'font-weight': o.w || 400, style: 'fill:' + (o.c || 'var(--ink)') + (o.halo ? ';paint-order:stroke;stroke:' + o.halo + ';stroke-width:5px;stroke-linejoin:round' : '') + (o.st || '') }, text); };
/* an svg's drawing size in stage pixels: the fit-stage scale __K is divided out */
export const box = s => { const q = s.getBoundingClientRect(), k = window.__K || 1, r = { width: q.width / k, height: q.height / k }; s.replaceChildren(); s.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`); return [r.width, r.height]; };
export const pt = (cx, cy, r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
export const arc = (cx, cy, r0, r1, a0, a1) => { const L = a1 - a0 > Math.PI ? 1 : 0, p = [pt(cx, cy, r1, a0), pt(cx, cy, r1, a1), pt(cx, cy, r0, a1), pt(cx, cy, r0, a0)]; return `M${p[0]}A${r1} ${r1} 0 ${L} 1 ${p[1]}L${p[2]}A${r0} ${r0} 0 ${L} 0 ${p[3]}Z`; };
