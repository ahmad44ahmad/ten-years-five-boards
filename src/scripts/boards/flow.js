/* board 2, the transition path: lens -> topic -> outcome */
import { D, TP } from '../core/data.js';
import { st, F } from '../core/state.js';
import { $, el, R, S, T, box, narrow } from '../core/dom.js';
import { C } from '../core/palette.js';
import { sum, pc, cnt, pts, cntPts } from '../core/format.js';
import { hov, act, keys, tip, tipHtml } from '../tooltip.js';
import { open } from '../evidence.js';
import { LENS } from '../../data/copy.js';

/* the group an event belongs to under the chosen lens */
const group = e => st.lens === 'r' && e.r === 'r0' ? e.l === 'em' ? 'r0e' : 'r0o' : String(e[st.lens]);
/* a label in lines of at most n letters; a comma ends its line */
const wrap = (text, n) => text.split(' ').reduce((a, w) => { const l = a.length - 1; if (l >= 0 && !a[l].endsWith('،') && (a[l] + ' ' + w).length <= n) a[l] += ' ' + w; else a.push(w); return a; }, []);

/* the middles of labels in one column. Each stands beside its own node's; where thin nodes bring labels together they give way, up and
   down alike, and none goes past lo or hi. a = [{ y, half }], from the top down */
const spread = (a, lo, hi) => {
  const down = y => { y.forEach((v, i) => { y[i] = Math.max(v, i ? y[i - 1] + a[i - 1].half + a[i].half : lo + a[i].half); }); return y; };
  const up = y => { for (let i = y.length; i--;) y[i] = Math.min(y[i], i < y.length - 1 ? y[i + 1] - a[i + 1].half - a[i].half : hi - a[i].half); return y; };
  const own = () => a.map(t => t.y), d = down(own()), q = up(own());
  return down(up(d.map((v, i) => (v + q[i]) / 2)));
};

/* On a phone the third column goes: the orange already is the outcome, and each topic's label counts it. What is left is
   two columns, each node with room for its own label, however few its events. */
function flowPhone(s, w, h, L, es, ks, ts) {
  const f = 14, nw = 14, xa = w - 7.2 * f, xb = 7.6 * f, top = 2 * f, H = h - top - f, get = { a: group, t: e => e.t }, words = { a: k => wrap(L.o[k], 15), t: t => wrap(D.names[t], 18) };
  // the largest scale at which every node, or its label where that is taller, still fits the column
  const slot = (c, k) => 1.2 * f * Math.max(3, words[c](k).length + 1), gap = 1.1 * f, need = (keys, c, u) => keys.reduce((n, k) => n + Math.max(slot(c, k), es.filter(e => get[c](e) === k).length * u + gap), 0);
  let lo = 0, hi = H / es.length; for (let i = 0; i < 40; i++) { const u = (lo + hi) / 2; if (Math.max(need(ks, 'a', u), need(ts, 't', u)) <= H) lo = u; else hi = u; }
  const u = lo, col = (keys, c) => { const o = {}, spare = (H - need(keys, c, u)) / keys.length; let y = top; keys.forEach(k => { const v = es.filter(e => get[c](e) === k), room = Math.max(slot(c, k), v.length * u + gap) + spare; o[k] = { v, y: y + (room - v.length * u) / 2, mid: y + room / 2, top: y, room }; o[k].use = o[k].y; y += room; }); return o; };
  const A = col(ks, 'a'), M = col(ts, 't'), G = S(s, 'g', {}), rib = {};
  [1, 0].forEach(m => { ks.forEach(k => ts.forEach(t => { const v = A[k].v.filter(e => e.t === t && e.m === m); if (v.length) { rib[m + k + t] = { v, y0: A[k].use }; A[k].use += v.length * u; } })); });
  [1, 0].forEach(m => ts.forEach(t => ks.forEach(k => { const r = rib[m + k + t]; if (r) { r.y1 = M[t].use; M[t].use += r.v.length * u; } })));
  [0, 1].forEach(m => ks.forEach(k => ts.forEach(t => {
    const r = rib[m + k + t]; if (!r) return;
    const x0 = xa, x1 = xb + nw, c = (x0 + x1) / 2, d = r.v.length * u, p = S(G, 'path', { d: `M${x0} ${r.y0}C${c} ${r.y0} ${c} ${r.y1} ${x1} ${r.y1}V${r.y1 + d}C${c} ${r.y1 + d} ${c} ${r.y0 + d} ${x0} ${r.y0 + d}Z`, fill: m ? C.or : C.b20, 'fill-opacity': m ? .88 : .62 });
    act(p, `${L.o[k]}، ${D.names[t]}، ${cntPts(r.v.length, m ? r.v.length : 0)}`, () => open(L.o[k] + '، ' + D.names[t], r.v));
  })));
  T(s, xa, .7 * f, L.n, { at: 'right', w: 600, s: f, c: 'var(--mut)' }); T(s, xb + nw, .7 * f, 'الموضوع', { at: 'left', w: 600, s: f, c: 'var(--mut)' });
  const node = (x, n, fill, name, lines, at, tx, x0, x1) => {
    const g = S(s, 'g', {}); S(g, 'rect', { x, y: n.y, width: nw, height: Math.max(2, n.v.length * u), rx: 3, fill });
    lines.forEach((t, i) => { const last = i === lines.length - 1; T(g, tx, n.mid + (i - (lines.length - 1) / 2) * 1.2 * f, t, { at, s: last ? 13 : f, w: last ? 400 : 600, c: last ? 'var(--mut)' : 'var(--ink)' }); });
    // the node and its label are one target, as tall as the node's room
    S(g, 'rect', { x: x0, y: n.top, width: x1 - x0, height: n.room, fill: 'transparent' }); act(g, name + ' ' + cntPts(n.v.length, sum(n.v, 'm')), () => open(name, n.v));
  };
  ks.forEach(k => node(xa, A[k], C.navy, L.o[k], [...words.a(k), cnt(A[k].v.length)], 'right', xa + nw + .5 * f, xa, w));
  ts.forEach(t => { const k = sum(M[t].v, 'm'); node(xb, M[t], C.teal, D.names[t], [...words.t(t), cnt(M[t].v.length) + (k ? '، منها ' + k : '')], 'left', xb - .5 * f, 0, xb + nw); });
  s.onclick = near; return A;
}
/* half of the ribbons are thinner than 4 px: a touch that meets no target is given to the nearest one within 12 px. Wide clear edges would not do:
   the ribbons lie side by side, and each would cover its neighbours */
const near = ev => {
  if (ev.target.closest('.hit')) return;
  for (let r = 2; r <= 12; r += 2) for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, n = document.elementFromPoint(ev.clientX + r * Math.cos(a), ev.clientY + r * Math.sin(a))?.closest('#flow .hit');
    if (n) { n.dispatchEvent(new MouseEvent('click')); return; }
  }
};

/* The laptop's pin: the first press on a node or a ribbon keeps its path lit, and the bar over the drawing offers its events; the same one
   again opens them. pin is the pressed one's name, so that it is found again when a filter, a lens or the window's size draws the board
   anew. let go: Escape or the bar's second button; hold is the drawing's own, made with it */
let pin = '', hold = () => {};
const bar = (is, back) => {
  const n = $('#pin'), [see, off] = n.children; n.hidden = !is; if (!is) return;
  see.textContent = 'اعرض الأحداث (' + is.v.length + ')'; see.setAttribute('aria-label', see.textContent + ': ' + is.title); see.onclick = () => open(is.title, is.v); off.onclick = back;
};
/* a link starts from what the page opens with: no path is lit */
export const unpin = () => { pin = ''; };
/* the five printed boards leave the pin out: a path that is lit would stand there with nothing to say why. It is back when f has run */
export const unpinned = f => { const was = pin; pin = ''; try { f(); } finally { pin = was; } };
addEventListener('keydown', ev => { if (ev.key === 'Escape' && pin && st.b === 1 && !$('dialog[open]')) hold('', true); });

/* ribbons run from the lens's groups (right) through the topics to the outcome (left); thickness = events */
export function flow() {
  const s = $('#flow'), [w, h] = box(s), L = LENS[st.lens], es = F(), f = R(), ks = (L.ord || Object.keys(L.o)).filter(k => es.some(e => group(e) === k));
  s.onclick = null; s.classList.remove('on'); bar(); if (!es.length || narrow()) pin = '';
  const ts = TP.filter(t => es.some(e => e.t === t)).sort((a, b) => { const q = t => { const v = es.filter(e => e.t === t); return sum(v, 'm') / v.length; }; return q(b) - q(a) || es.filter(e => e.t === b).length - es.filter(e => e.t === a).length; });
  if (!es.length) { T(s, w / 2, h / 2, 'لا أحداث بهذا الاختيار', { s: 1.4 * f }); rates(L, [], {}, es); return; }
  if (narrow()) { rates(L, ks, flowPhone(s, w, h, L, es, ks, ts), es); return; }
  const nw = .9 * f, xa = w - 11.2 * f, xb = w * .42, xc = 8.5 * f, top = 2.2 * f, H = h - top - 4, gaps = Math.max(ts.length, ks.length) - 1 /* of the longer column: with one topic chosen the groups would touch, and their labels crowd */, gap = Math.min(1.1 * f, H * .25 / Math.max(1, gaps)), u = (H - gap * gaps) / es.length;
  const col = (keys, get) => { const g = keys.length > 1 ? (H - u * es.length) / (keys.length - 1) : 0, o = {}; let y = top; keys.forEach(k => { const v = es.filter(e => get(e) === k); o[k] = { y, v, in: y, o: y }; y += v.length * u + g; }); return o; };
  const A = col(ks, group), M = col(ts, e => e.t), O = col(['1', '0'].filter(k => es.some(e => String(e.m) === k)), e => String(e.m));
  const G = S(s, 'g', {}), paths = [], rib = (x0, y0, x1, y1, n, m, v, tags) => { const t = n * u, c = (x0 + x1) / 2, p = S(G, 'path', { d: `M${x0} ${y0}C${c} ${y0} ${c} ${y1} ${x1} ${y1}V${y1 + t}C${c} ${y1 + t} ${c} ${y0 + t} ${x0} ${y0 + t}Z`, fill: m ? C.or : C.b20, 'fill-opacity': m ? .88 : .62 }); p._v = v; p._t = tags; paths.push(p); return p; };
  const lit = q => { s.classList.toggle('on', !!q); if (q) paths.forEach(p => p.classList.toggle('hi', q(p))); }, focus = q => { if (!pin) lit(q); }, blur = () => { if (!pin) lit(); };
  // everything that can be pinned, by name: its element, its events and their title, and the ribbons it lights
  const all = new Map(), press = id => pin === id ? open(all.get(id).title, all.get(id).v) : hold(id), pinned = (id, n, title, v, q) => { all.set(id, { n, title, v, q }); n.setAttribute('aria-pressed', false); };
  // key: let go by the keyboard. The focus goes back from the bar, which is about to leave, to what was pinned, and lights nothing there
  hold = (id, key) => { const was = all.get(pin), is = all.get(id); if (key && $('#pin').contains(document.activeElement)) { was?.n.focus({ preventScroll: true }); tip.style.display = 'none'; } was?.n.setAttribute('aria-pressed', false); is?.n.setAttribute('aria-pressed', true); pin = is ? id : ''; lit(is?.q); bar(is, ev => hold('', !ev.detail)); };
  [1, 0].forEach(m => ks.forEach(k => ts.forEach(t => { const v = A[k].v.filter(e => e.t === t && e.m === m); if (v.length) (A[k].q ||= {})[m + t] = v; })));
  [1, 0].forEach(m => { ks.forEach(k => ts.forEach(t => { const v = A[k].q[m + t]; if (v) { v.y0 = A[k].o; A[k].o += v.length * u; } })); });
  [1, 0].forEach(m => ts.forEach(t => ks.forEach(k => { const v = A[k].q[m + t]; if (v) { v.y1 = M[t].in; M[t].in += v.length * u; } })));
  const ribbon = (p, id, name, title, v, m, q) => { const says = m ? pts(v.length) : cnt(v.length) + ' بلا نقطة فارقة'; pinned(id, p, title, v, q); hov(p, tipHtml(name, says), () => focus(q), blur); p.classList.add('hit'); p.addEventListener('click', () => press(id)); keys(p, `${name}، ${says}`, () => press(id)); };
  [0, 1].forEach(m => ks.forEach(k => ts.forEach(t => { const v = A[k].q[m + t]; if (!v) return; const p = rib(xa, v.y0, xb + nw, v.y1, v.length, m, v, [k, t]); ribbon(p, `a:${k}:${t}:${m}`, `${L.o[k]} ← ${D.names[t]}`, L.o[k] + '، ' + D.names[t], v, m, q => q === p || (q._t[1] === t && q._t[0] === 'o' + m)); })));
  [1, 0].forEach(m => ts.forEach(t => { const v = M[t].v.filter(e => e.m === m); if (!v.length) return; const p = rib(xb, M[t].o, xc + nw, O[m].in, v.length, m, v, ['o' + m, t]); M[t].o += v.length * u; O[m].in += v.length * u; ribbon(p, `o:${t}:${m}`, D.names[t], D.names[t], v, m, q => q._t[1] === t); }));
  const node = (id, x, n, c, label, q) => { const r = S(s, 'rect', { x, y: n.y, width: nw, height: Math.max(2, n.v.length * u), rx: 3, fill: c }); pinned(id, r, label, n.v, q); act(r, label + ' ' + cnt(n.v.length), () => press(id)); hov(r, tipHtml(label, `${cnt(n.v.length)}، منها ${pts(sum(n.v, 'm'))}`), () => focus(q), blur); };
  const two = (x, n, label, sub, at, halo) => { const y = n.y + n.v.length * u / 2; T(s, x, y - .62 * f, label, { s: f, w: 600, at, halo }); T(s, x, y + .62 * f, sub, { at, halo, c: 'var(--mut)' }); };
  const on = L.n; T(s, xa, .7 * f, on, { at: 'right', w: 600, c: 'var(--mut)' }); T(s, xb + nw, .7 * f, 'الموضوع', { at: 'left', w: 600, c: 'var(--mut)' }); T(s, xc + nw, .7 * f, 'النتيجة', { at: 'left', w: 600, c: 'var(--mut)' });
  const names = ks.map(k => { const lines = [...wrap(L.o[k], 17), cnt(A[k].v.length)]; return { lines, half: lines.length * .65 * f, y: A[k].y + A[k].v.length * u / 2 }; }), mids = spread(names, 1.4 * f, h);
  ks.forEach((k, j) => { node('a:' + k, xa, A[k], C.navy, L.o[k], p => p._t[0] === k); names[j].lines.forEach((x, i, a) => T(s, xa + nw + .6 * f, mids[j] + (i - (a.length - 1) / 2) * 1.3 * f, x, { at: 'right', s: i === a.length - 1 ? 0 : f, w: i === a.length - 1 ? 400 : 600, c: i === a.length - 1 ? 'var(--mut)' : 'var(--ink)' })); });
  ts.forEach(t => { node('t:' + t, xb, M[t], C.teal, D.names[t], p => p._t[1] === t); const n = M[t].v.length, k = sum(M[t].v, 'm'), y = M[t].y + n * u / 2; if (n * u + gap > 2.75 * f) two(xb - .6 * f, M[t], D.names[t], `${cnt(n)}، ${k ? 'منها ' + pts(k) : 'بلا نقطة فارقة'}`, 'left', C.white); else T(s, xb - .6 * f, y, `${D.names[t]}: ${cnt(n)}${k ? '، منها ' + k : ''}`, { s: f, w: 600, at: 'left', halo: C.white }); });
  if (O[1]) { node('o:1', xc, O[1], C.or, 'نقاط فارقة', p => p._v.every(e => e.m)); two(xc - .6 * f, O[1], 'نقاط فارقة', cnt(O[1].v.length), 'left'); }
  if (O[0]) { node('o:0', xc, O[0], C.b40, 'بقية الأحداث', p => p._v.every(e => !e.m)); two(xc - .6 * f, O[0], 'بقية الأحداث', cnt(O[0].v.length), 'left'); }
  if (pin) hold(pin);
  rates(L, ks, A, es);
}

/* the side card: each group's share of turning points, the shown events' average as a dashed line. A bar is as thick as its group is large,
   by the square root, so that 11 events are not drawn like 119. Under ten events a share says nothing: the count stands alone */
function rates(L, ks, A, es) {
  $('#rt').textContent = L.r; const avg = sum(es, 'm') / es.length, most = Math.max(...ks.map(k => A[k].v.length));
  $('#rate').replaceChildren(...ks.map(k => [k, A[k].v, sum(A[k].v, 'm')]).sort((a, b) => b[2] / b[1].length - a[2] / a[1].length).map(([k, v, m]) => { const b = el('button', '', `<span class="n"><span>${L.o[k]}</span><b>${v.length < 10 ? '' : pc(m, v.length)}</b></span><span class="bar" style="display:block;height:${(.45 + .6 * Math.sqrt(v.length / most)).toFixed(3)}rem"><i style="width:${100 * m / v.length}%"></i><u style="inset-inline-start:${100 * avg}%"></u></span><span class="note">${m} من ${v.length}</span>`); act(b, `${L.o[k]}، ${m} من ${v.length}`, () => open(L.o[k], v)); return b; }));
}
