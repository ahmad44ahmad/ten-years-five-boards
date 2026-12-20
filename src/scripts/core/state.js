/* the shared selection state and the filter every board reads */
import { EV } from './data.js';

export const st = { b: 0, y0: 2016, y1: 2026, t: '', k: 'all', mo: 0, l: '', lens: 'l', age: false, yr: 2024 };
export const F = skip => EV.filter(e => (skip === 'y' || (e.y >= st.y0 && e.y <= st.y1)) && (skip === 't' || !st.t || e.t === st.t) && (skip === 'mo' || !st.mo || e.mo === st.mo) && (skip === 'l' || !st.l || e.l === st.l) && (st.k === 'all' || e[st.k]));

/* render() lives in controls.js; boards reach it through this hook */
export const hooks = { render: () => {} };
export const tog = (k, v, z) => { st[k] = st[k] === v ? z : v; hooks.render(); };
