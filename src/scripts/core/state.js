/* the shared selection state and the filter every board reads */
import { EV } from './data.js';

export const st = { b: 0, y0: 2016, y1: 2026, t: '', k: 'all', mo: 0, l: '', lens: 'l', read: 'n', age: false, yr: 2024, grow: false, run: false };
/* the events the selection shows; skip names the filters a chart applies itself ('y', 't', 'mo', 'l' or 'k') */
export const F = (...skip) => EV.filter(e => (skip.includes('y') || (e.y >= st.y0 && e.y <= st.y1)) && (skip.includes('t') || !st.t || e.t === st.t) && (skip.includes('mo') || !st.mo || e.mo === st.mo) && (skip.includes('l') || !st.l || e.l === st.l) && (skip.includes('k') || st.k === 'all' || e[st.k]));
/* grow: the decade is building up from 2016 (played, or stopped part way); run: it is playing now */
/* read: what board 3's map says of each place (READS, copy.js). It is a way of reading and no filter: "clear" leaves it, the link leaves it out */
/* a year outside the selected range */
export const outY = y => y < st.y0 || y > st.y1;
/* the whole decade is selected */
export const allYears = () => st.y0 === 2016 && st.y1 === 2026;

/* render() lives in controls.js; boards reach it through this hook */
export const hooks = { render: () => {} };
export const tog = (k, v, z) => { st[k] = st[k] === v ? z : v; hooks.render(); };
