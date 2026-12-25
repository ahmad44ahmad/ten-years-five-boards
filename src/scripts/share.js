/* The link to what is on screen. "#1:k=c,y=2021-2026" after the page's address opens board 1 with that selection.
   It is read at the opening, and whenever the address changes in an open page (controls.js); the address then goes back to #1 .. #5, and the
   filters never change it. That is why a link is given its selection here: location.hash names the board alone. So a link is good for one arrival:
   Back and Forward find the board, not what was selected on it. core/copy.js picks the address and copies. */
import { TP } from './core/data.js';
import { st, allYears } from './core/state.js';
import { $ } from './core/dom.js';
import { copyText, shareUrl } from './core/copy.js';
import { say } from './tooltip.js';
import { KINDS, LEAD, LENS, SHARE } from '../data/copy.js';

/* the reader, or the years as they play, have narrowed the whole decade down */
export const chosen = () => !allYears() || !!st.t || st.k !== 'all' || !!st.mo || !!st.l;

export const selection = () => {
  const own = { k: st.k !== 'all' && st.k, t: st.t, mo: st.mo, l: st.l, y: !allYears() && (st.y0 === st.y1 ? st.y0 : st.y0 + '-' + st.y1), lens: st.b === 1 && st.lens !== 'l' && st.lens };
  const said = Object.entries(own).filter(a => a[1]).map(a => a.join('=')).join();
  return '#' + (st.b + 1) + (said && ':' + said);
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
/* puts the address's selection into st and returns its board. Boards 4 and 5 show no selection, but the way to print from inside a frame
   (print.js) passes through here, and the other three are printed with it */
export function readLink() {
  let h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch { /* not an encoded address: read as it stands */ }
  const [n, rest = ''] = h.split(':'), b = Math.min(4, Math.max(0, (parseInt(n) || 1) - 1));
  for (const [k, v = ''] of rest.split(',').map(a => a.split('='))) if (Object.keys(VALUES).includes(k)) Object.assign(st, VALUES[k](v, b) || {});
  return b;
}

/* the click handler itself: nothing may be awaited before copyText, or Safari no longer counts it as the reader's own act */
export async function copyLink() {
  const ok = await copyText(shareUrl(selection()));
  say($('#copy'), ok ? SHARE.done : SHARE.failed);
}
