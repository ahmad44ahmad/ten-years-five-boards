/* The link to what is on screen. "#1:k=c,y=2021-2026" after the published address opens board 1 with that selection.
   It is read once, at the opening; the address then goes back to #1 .. #5, and the filters never change it. The page may
   sit in a frame (Google Sites), whose address is not the page's own, so a link is built on the one in og:url. */
import { TP } from './core/data.js';
import { st, allYears } from './core/state.js';
import { $ } from './core/dom.js';
import { say } from './tooltip.js';
import { KINDS, LEAD, LENS, SHARE } from '../data/copy.js';

/* the reader, or the years as they play, have narrowed the whole decade down */
export const chosen = () => !allYears() || !!st.t || st.k !== 'all' || !!st.mo || !!st.l;

const link = () => {
  const own = { k: st.k !== 'all' && st.k, t: st.t, mo: st.mo, l: st.l, y: !allYears() && (st.y0 === st.y1 ? st.y0 : st.y0 + '-' + st.y1), lens: st.b === 1 && st.lens !== 'l' && st.lens };
  return $('meta[property="og:url"]').content + '#' + (st.b + 1) + ':' + Object.entries(own).filter(a => a[1]).map(a => a.join('=')).join();
};
/* what each key may say; anything else is passed over, so that a damaged link still opens its board */
const VALUES = {
  k: v => KINDS.slice(1).some(a => a[0] === v) && { k: v },
  t: v => TP.includes(v) && { t: v },
  mo: v => /^([1-9]|1[0-2])$/.test(v) && { mo: +v },
  l: v => Object.keys(LEAD).includes(v) && { l: v },
  y: v => { const m = /^(\d{4})(?:-(\d{4}))?$/.exec(v), a = m && +m[1], b = m && +(m[2] || m[1]); return m && a >= 2016 && a <= b && b <= 2026 && { y0: a, y1: b }; },
  lens: (v, b) => b === 1 && Object.keys(LENS).includes(v) && { lens: v },
};
/* puts the address's selection into st and returns its board; boards 4 and 5 have no filters */
export function readLink() {
  let h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch { /* not an encoded address: read as it stands */ }
  const [n, rest = ''] = h.split(':'), b = Math.min(4, Math.max(0, (parseInt(n) || 1) - 1));
  if (b < 3) for (const [k, v = ''] of rest.split(',').map(a => a.split('='))) if (Object.keys(VALUES).includes(k)) Object.assign(st, VALUES[k](v, b) || {});
  return b;
}

/* the older way to the clipboard, open to a frame that is refused the newer one. 16px: a smaller field makes Safari zoom in */
function byHand(text) {
  const n = document.createElement('textarea'); n.value = text; n.readOnly = true; n.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:0;opacity:0;font-size:16px';
  document.body.append(n); n.focus({ preventScroll: true }); n.setSelectionRange(0, text.length);
  try { return document.execCommand('copy'); } catch { return false; } finally { n.remove(); }
}
export async function copyLink() {
  const n = $('#copy'), url = link(), ring = n.matches(':focus-visible'); let ok = true;
  try { await navigator.clipboard.writeText(url); } catch { ok = byHand(url); n.focus({ preventScroll: true, focusVisible: ring }); }
  say(n, ok ? SHARE.done : SHARE.failed);
}
