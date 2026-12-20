/* the event register, read from <script id="data"> */
export const D = JSON.parse(document.getElementById('data').textContent);
export const ALL = D.ev, EV = ALL.filter(e => e.t), BY = new Map(ALL.map(e => [e.i, e]));
export const YS = [...Array(11)].map((_, i) => 2016 + i);
export const TP = ['c', 'n', 'b', 'd', 's', 'g', 'e', 'o', 'f'];
