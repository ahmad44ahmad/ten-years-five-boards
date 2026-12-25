/* number and Arabic plural formatting */
export const sum = (a, k) => a.reduce((s, e) => s + e[k], 0);
export const ltr = s => '<span dir="ltr">' + s + '</span>';
export const pc = (a, b) => ltr((b ? Math.round(100 * a / b) : 0) + '%');
/* a text in Arabic with its numbers, dates, addresses and Latin names each kept in one piece */
export const runs = s => String(s).replace(/[A-Za-z0-9]+(?:[ .,/:·-]+[A-Za-z0-9]+)*%?/g, m => ltr(m));
export const nf = n => n.toLocaleString('en-US');
export const form = (n, one, two, few, acc, gen) => { const r = n % 100; return n === 0 ? 'لا ' + few : n === 1 ? one : n === 2 ? two : r >= 3 && r <= 10 ? n + ' ' + few : r >= 11 ? n + ' ' + acc : n + ' ' + gen; };
export const cnt = n => form(n, 'حدث واحد', 'حدثان', 'أحداث', 'حدثاً', 'حدث');
export const npos = n => form(n, 'جمعية واحدة', 'جمعيتان', 'جمعيات', 'جمعية', 'جمعية');
export const pts = n => form(n, 'نقطة فارقة واحدة', 'نقطتان فارقتان', 'نقاط فارقة', 'نقطة فارقة', 'نقطة فارقة');
/* the counted word alone, where the number stands apart from it in a type of its own */
export const noun = (n, one, two, few, acc) => { const r = n % 100; return n === 0 || r >= 3 && r <= 10 ? few : r >= 11 ? acc : r === 2 ? two : one; };
/* "n events, of which k turning points"; the clause is left out when k is 0 */
export const cntPts = (n, k) => cnt(n) + (k ? '، منها ' + pts(k) : '');
