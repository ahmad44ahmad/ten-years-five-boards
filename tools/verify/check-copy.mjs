// The numbers written in the boards' prose (src/data/copy.js, src/index.html) are typed by hand. This check
// recomputes each one from src/data/events.json and fails when they part, or when a quoted phrase is no
// longer in the copy (so a check cannot go stale silently). It never edits the copy.
//   node tools/verify/check-copy.mjs
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../build.mjs';
import { B, FT, LENS } from '../../src/data/copy.js';
import { sum, pc, nf } from '../../src/scripts/core/format.js';

const D = JSON.parse(readFileSync(join(ROOT, 'src', 'data', 'events.json'), 'utf8'));
const HTML = readFileSync(join(ROOT, 'src', 'index.html'), 'utf8');
const ALL = D.ev, EV = ALL.filter(e => e.t), BY = new Map(ALL.map(e => [e.i, e]));
const years = (a, b) => EV.filter(e => e.y >= a && e.y <= b).length / (b - a + 1);
const place = p => EV.filter(e => e.p === p).length;
const TH = D.th.map(t => ({ ...t, ys: new Set(t.ids.map(i => BY.get(i).y)) }));
const cohort = Object.entries(TH.reduce((c, t) => (c[t.a] = (c[t.a] || 0) + 1, c), {})).sort((a, b) => b[1] - a[1]);
const X = D.xl, span = (a, b, k) => X.slice(a, b).reduce((s, r) => s + r[k], 0);
const mi = EV.filter(e => e.l === 'mi'), cross = EV.filter(e => e.x);

const checks = [
  [FT[0], '206 أحداث في قطاع التنمية', EV.length, 206],
  [FT[0], 'و98 حدثاً مصدرها حساب الإمارة', EV.filter(e => e.s === 'Emara_Albaha').length, 98],
  [B[0].h, 'تضاعف المرصود من أحداث التنمية منذ 2019', years(2019, 2026) / years(2016, 2018) >= 2, true],
  [B[0].h, 'وديسمبر وحده يحمل خُمسها', Math.abs(EV.filter(e => e.mo === 12).length / EV.length - .2) < .025, true],
  [B[0].p, 'من نحو 10 أحداث في السنة قبل 2019', Math.round(years(2016, 2018)), 10],
  [B[0].p, 'إلى نحو 22 بعدها', Math.round(years(2019, 2026)), 22],
  [LENS.l.h, 'الوزارة تتصدر 12 حدثاً فقط', mi.length, 12],
  [LENS.l.h, 'لكن 7 منها نقاط فارقة', sum(mi, 'm'), 7],
  [LENS.x.h, 'يصير أكثر من نصف الأحداث نقاطاً فارقة', sum(cross, 'm') / cross.length > .5, true],
  [B[2].h, 'المخواة أكثر المحافظات ذكراً', ['ba', 'bj', 'qu', 'hj', 'aq', 'ql', 'md', 'bh', 'gz'].every(p => place(p) < place('mk')), true],
  [B[2].h, 'وبني حسن وغامد الزناد بلا حدث باسميهما', place('bh') + place('gz'), 0],
  [FT[2], 'ورد اسم غامد الزناد مرة واحدة خارج تصنيف القطاع', ALL.filter(e => !e.t && [e.e, e.n, e.w].join(' ').includes('غامد الزناد')).length, 1],
  [B[3].h, 'فوج 2019 هو الأكبر: 8 برامج وشراكات', cohort[0][0] + ':' + cohort[0][1] + (cohort[1][1] < cohort[0][1] ? '' : ' (tied)'), '2019:8'],
  [B[3].h, 'ظهرت 6 منها مجدداً في 2025 أو 2026', TH.filter(t => t.a === 2019 && (t.ys.has(2025) || t.ys.has(2026))).length, 6],
  [FT[3], '21 برنامجاً وشراكة', TH.length, 21],
  [HTML, '13 برنامجاً بدأت حتى 2019', TH.filter(t => t.a <= 2019).length, 13],
  [B[4].h, 'منذ 2023 صارت الوزارة حاضرة في ' + pc(span(7, 11, 'x'), span(7, 11, 'v')), X[7].y, 2023],
  [B[4].h, 'بعد ' + pc(span(0, 7, 'x'), span(0, 7, 'v')) + ' قبلها', X[0].y + ':' + X[6].y, '2016:2022'],
  [FT[4], 'ومجموع جدوله 3,398', nf(span(0, 11, 'p')), '3,398'],
];

let bad = 0;
for (const [copy, says, is, want] of checks) {
  const quoted = copy.includes(says), ok = quoted && is === want;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  «${says.replace(/<[^>]+>/g, '')}»` + (ok ? '' : quoted ? `: the data gives ${is}, the copy says ${want}` : ': this phrase is no longer in the copy; update the check'));
}
console.log(`\n${bad ? 'FAIL' : 'PASS'}: ${checks.length - bad} of ${checks.length} quoted figures agree with the data.`);
console.log('Not checkable from the data: the caravan\'s eighth stop (board 3 note), the cover\'s 3,428 posts and the plans on board 5.');
process.exit(bad ? 1 : 0);
