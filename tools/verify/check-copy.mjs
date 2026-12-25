// The numbers written in the boards' prose (src/data/copy.js, src/index.html) are typed by hand. This check
// recomputes each one from src/data/events.json and fails when they part, or when a quoted phrase is no
// longer in the copy (so a check cannot go stale silently). It never edits the copy. First of all the data themselves are
// held to the totals typed by hand from the approved register (TALLY and XL in figures.mjs).
//   node tools/verify/check-copy.mjs
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../build.mjs';
import { B, FT, LENS } from '../../src/data/copy.js';
import { sum, pc, nf } from '../../src/scripts/core/format.js';
import { drift, load } from './figures.mjs';

const D = load(), slips = drift(D);
const HTML = readFileSync(join(ROOT, 'src', 'index.html'), 'utf8');
const ALL = D.ev, EV = ALL.filter(e => e.t), BY = new Map(ALL.map(e => [e.i, e]));
const years = (a, b) => EV.filter(e => e.y >= a && e.y <= b).length / (b - a + 1);
const place = p => EV.filter(e => e.p === p).length;
const TH = D.th.map(t => ({ ...t, ys: new Set(t.ids.map(i => BY.get(i).y)) }));
const cohort = Object.entries(TH.reduce((c, t) => (c[t.a] = (c[t.a] || 0) + 1, c), {})).sort((a, b) => b[1] - a[1]);
const X = D.xl, span = (a, b, k) => X.slice(a, b).reduce((s, r) => s + r[k], 0);
const mi = EV.filter(e => e.l === 'mi'), cross = EV.filter(e => e.x), rest = EV.filter(e => !e.x);
const role = r => { const v = EV.filter(e => e.r === r); return sum(v, 'm') / v.length; };

const checks = [
  [FT[0], '242 حدثاً في قطاع التنمية', EV.length, 242],
  [FT[0], 'حتى <span dir="ltr">9/12/2026</span>', EV.map(e => e.iso).sort().at(-1), '2026-12-09'],
  [FT[0], 'و143 حدثاً مصدرها حساب الإمارة', EV.filter(e => e.s === 'Emara_Albaha').length, 143],
  [B[0].h, 'تضاعف المرصود من أحداث التنمية منذ 2019', years(2019, 2026) / years(2016, 2018) >= 2, true],
  [B[0].h, 'وديسمبر وحده يحمل خُمسها', Math.abs(EV.filter(e => e.mo === 12).length / EV.length - .2) < .025, true],
  [B[0].p, 'من نحو 10 أحداث في السنة قبل 2019', Math.round(years(2016, 2018)), 10],
  [B[0].p, 'إلى نحو 26 بعدها', Math.round(years(2019, 2026)), 26],
  [LENS.l.h, 'الوزارة تتصدر 11 حدثاً فقط', mi.length, 11],
  [LENS.l.h, 'لكن 8 منها نقاط فارقة', sum(mi, 'm'), 8],
  [LENS.x.h, 'النقاط الفارقة ' + pc(sum(cross, 'm'), cross.length) + ' من لقاءات الإمارة بالوزارة', sum(cross, 'm') + ':' + cross.length, '23:64'],
  [LENS.x.h, 'و' + pc(sum(rest, 'm'), rest.length) + ' من بقية الأحداث', sum(rest, 'm') + ':' + rest.length, '31:178'],
  [LENS.r.h, 'ما تطلقه الإمارة أو تشارك فيه يتحول أكثر مما ترعاه', Math.min(role('r1'), role('r2')) > role('r3'), true],
  [B[2].h, 'المخواة أكثر المحافظات ذكراً', ['ba', 'bj', 'qu', 'hj', 'aq', 'ql', 'md', 'bh', 'gz'].every(p => place(p) < place('mk')), true],
  [B[2].h, 'وغامد الزناد أقلها: حدث واحد باسمها', place('gz') + ':' + ['ba', 'mk', 'bj', 'qu', 'hj', 'aq', 'ql', 'md', 'bh'].every(p => place(p) > 1), '1:true'],
  [HTML, 'إلا 4 منها: المندق والعقيق وقلوة والحجرة', EV.filter(e => e.e.includes('قافلة نماء الباحة') && e.p).map(e => e.p).join(), 'md,aq,ql,hj'],
  [B[3].h, 'فوج 2019 هو الأكبر: 8 برامج وشراكات', cohort[0][0] + ':' + cohort[0][1] + (cohort[1][1] < cohort[0][1] ? '' : ' (tied)'), '2019:8'],
  [B[3].h, 'ظهرت 5 منها مجدداً في 2025 أو 2026', TH.filter(t => t.a === 2019 && (t.ys.has(2025) || t.ys.has(2026))).length, 5],
  [FT[3], '21 برنامجاً وشراكة متتبعة في أحداث القطاع', TH.length + ':' + TH.every(t => t.ids.every(i => BY.get(i).t)), '21:true'],
  [HTML, '13 برنامجاً بدأت حتى 2019', TH.filter(t => t.a <= 2019).length, 13],
  [B[4].h, 'منذ 2023 صارت الوزارة حاضرة في ' + pc(span(7, 11, 'x'), span(7, 11, 'v')), X[7].y, 2023],
  [B[4].h, 'بعد ' + pc(span(0, 7, 'x'), span(0, 7, 'v')) + ' قبلها', X[0].y + ':' + X[6].y, '2016:2022'],
  [FT[4], 'ومجموع جدوله 3,398', nf(span(0, 11, 'p')), '3,398'],
];

let bad = slips.length;
console.log(slips.length ? 'FAIL  the data part from the approved register: ' + slips.join('; ') : 'ok    the data meet the totals of the approved register, group by group and year by year');
for (const [copy, says, is, want] of checks) {
  const quoted = copy.includes(says), ok = quoted && is === want;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  «${says.replace(/<[^>]+>/g, '')}»` + (ok ? '' : quoted ? `: the data gives ${is}, the copy says ${want}` : ': this phrase is no longer in the copy; update the check'));
}
console.log(`\n${bad ? 'FAIL' : 'PASS'}: ${checks.length - (bad - slips.length)} of ${checks.length} quoted figures agree with the data.`);
console.log('Not checkable from the data: the caravan\'s eighth stop (board 3 note), the cover\'s 3,428 posts and the plans on board 5.');
process.exit(bad ? 1 : 0);
