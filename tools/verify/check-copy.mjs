// The numbers written in the boards' prose (src/data/copy.js, src/index.html) are typed by hand. This check
// recomputes each one from src/data/events.json and fails when they part, or when a quoted phrase is no
// longer in the copy (so a check cannot go stale silently). It never edits the copy. First of all the data themselves are
// held to the totals typed by hand from the approved register (TALLY and XL in figures.mjs).
//   node tools/verify/check-copy.mjs
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../build.mjs';
import { B, CARAVAN, CLASSES, COHORT, FIND, FT, GROUPS, LENS, MAPS, MEET, NONE, NPO_LEAD, OFFICIAL, PL, PLANS, READS, ROLE, SCARP, SOURCE, UNCOUNTED } from '../../src/data/copy.js';
import { CONTEXT, GOV, GOV_SOURCE, LINE } from '../../src/data/context.js';
import { sum, pc, nf } from '../../src/scripts/core/format.js';
import { cells, drift, load, points } from './figures.mjs';

const D = load(), slips = drift(D);
const HTML = readFileSync(join(ROOT, 'src', 'index.html'), 'utf8');
const ALL = D.ev, EV = ALL.filter(e => e.t), BY = new Map(ALL.map(e => [e.i, e]));
const years = (a, b) => EV.filter(e => e.y >= a && e.y <= b).length / (b - a + 1);
const place = p => EV.filter(e => e.p === p).length;
const TH = D.th.map(t => ({ ...t, ys: new Set(t.ids.map(i => BY.get(i).y)) }));
const gaps = TH.flatMap(t => { const ys = [...t.ys].sort(); return ys.slice(1).map((y, i) => [ys[i], y]); });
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
  [HTML, 'متوسط الشهر (20.2 للعقد كله)', (EV.length / 12).toFixed(1), '20.2'],
  [HTML, 'ديسمبر 2026 غير مكتمل', EV.map(e => e.iso).sort().at(-1) < '2026-12-31', true],
  [LENS.l.h, 'الوزارة تتصدر 11 حدثاً فقط', mi.length, 11],
  [LENS.l.h, 'لكن 8 منها نقاط فارقة', sum(mi, 'm'), 8],
  [LENS.x.h, 'النقاط الفارقة ' + pc(sum(cross, 'm'), cross.length) + ' من لقاءات الإمارة بالوزارة', sum(cross, 'm') + ':' + cross.length, '23:64'],
  [LENS.x.h, 'و' + pc(sum(rest, 'm'), rest.length) + ' من بقية الأحداث', sum(rest, 'm') + ':' + rest.length, '31:178'],
  [LENS.r.h, 'ما تطلقه الإمارة أو تشارك فيه يتحول أكثر مما ترعاه', Math.min(role('r1'), role('r2')) > role('r3'), true],
  [B[2].h, 'المخواة أكثر المحافظات ذكراً', ['ba', 'bj', 'qu', 'hj', 'aq', 'ql', 'md', 'bh', 'gz'].every(p => place(p) < place('mk')), true],
  [B[2].h, 'وغامد الزناد أقلها: حدث واحد باسمها', place('gz') + ':' + ['ba', 'mk', 'bj', 'qu', 'hj', 'aq', 'ql', 'md', 'bh'].every(p => place(p) > 1), '1:true'],
  [MAPS.rate, 'الأعداد من 1 إلى 9', (c => [Math.min(...c), Math.max(...c)].join())(Object.keys(GOV).filter(p => p !== 'ba').map(place)), '1,9'],
  [MAPS.rate, 'أحداث العقد لكل 10 آلاف نسمة (تعداد 2022،', Object.values(GOV).reduce((s, g) => s + g.pop, 0), 339174],
  [MAPS.npo, '199 جمعية في نوفمبر 2026', Object.values(GOV).reduce((s, g) => s + g.n26, 0), 199],
  [MAPS.caravan(4), 'القوس: قافلة نماء الباحة، 4 محطات مذكورة بأسمائها من 8، بترتيب تواريخها في ديسمبر 2023', EV.filter(e => e.e.includes('قافلة نماء الباحة') && e.p).length + ':' + EV.filter(e => e.e.includes('قافلة نماء الباحة') && e.p).every(e => e.y === 2023 && e.mo === 12), '4:true'],
  [HTML, 'بلغت قافلة نماء الباحة محطتها الثامنة', EV.some(e => e.e.includes('قافلة نماء الباحة') && e.e.includes('في محطتها الثامنة')), true],
  [FT[2], 'والنطاقات الثلاثة تقريبية للعرض', new Set(Object.values(GOV).map(g => g.band)).size, 3],
  [HTML, 'إلا 4 منها: المندق والعقيق وقلوة والحجرة', EV.filter(e => e.e.includes('قافلة نماء الباحة') && e.p).map(e => e.p).join(), 'md,aq,ql,hj'],
  [B[3].h, 'فوج 2019 هو الأكبر: 8 برامج وشراكات', cohort[0][0] + ':' + cohort[0][1] + (cohort[1][1] < cohort[0][1] ? '' : ' (tied)'), '2019:8'],
  [B[3].h, 'ظهرت 5 منها مجدداً في 2025 أو 2026', TH.filter(t => t.a === 2019 && (t.ys.has(2025) || t.ys.has(2026))).length, 5],
  [FT[3], '21 برنامجاً وشراكة متتبعة في أحداث القطاع', TH.length + ':' + TH.every(t => t.ids.every(i => BY.get(i).t)), '21:true'],
  [HTML, '<h2>13 برنامجاً بدأت حتى 2019: كم منها ظهر في كل عمر أو بعده، أو في 2025 أو 2026</h2>', TH.filter(t => t.a <= 2019).length, 13],
  [HTML, 'سنتان أو أقل بين ظهورين', Math.max(...gaps.filter(g => g[1] - g[0] < 3).map(g => g[1] - g[0])), 2],
  [HTML, '3 سنوات فأكثر بين ظهورين', Math.min(...gaps.filter(g => g[1] - g[0] > 2).map(g => g[1] - g[0])), 3],
  [B[4].h, 'منذ 2023 صارت الوزارة حاضرة في ' + pc(span(7, 11, 'x'), span(7, 11, 'v')), X[7].y, 2023],
  [B[4].h, 'بعد ' + pc(span(0, 7, 'x'), span(0, 7, 'v')) + ' قبلها', X[0].y + ':' + X[6].y, '2016:2022'],
  [FT[4], 'ومجموع جدوله 3,398', nf(span(0, 11, 'p')), '3,398'],
  [HTML, 'منشورات مفحوصة: ارتفاع العمود، وأعلاه 434', Math.max(...X.map(r => r.p)), 434],
  [HTML, 'أحداث موثقة: مساحة الدائرة، وأكبرها 23', Math.max(...X.map(r => r.v)), 23],
];

/* the official figures for context (src/data/context.js): each share, change, density and sum, computed from its own parts */
const C = Object.fromEntries(CONTEXT.map(r => [r.id, r])), of = (...ids) => { const v = ids.map(i => C[i]); if (!v.every(r => r.series && r.series === v[0].series)) throw new Error('two series compared: ' + ids); return v.map(r => r.value); };
const change = (a, b) => (100 * Math.abs(b - a) / a).toFixed(1), per = (n, pop) => (1e4 * n / pop).toFixed(2), all = k => Object.values(GOV).reduce((t, g) => t + g[k], 0), pop = C.pop.value;
checks.push(
  [C.pop.note, '1.05% من سكان المملكة', (100 * pop / C.pop.sa).toFixed(2), '1.05'],
  [C.elder.note, '(14,543) إلى من هم بين 15 و64 سنة (231,307)', C.elder.base.map(nf).join(' ') + ' ' + (100 * C.elder.base[0] / C.elder.base[1]).toFixed(1) + ':' + C.elder.value, '14,543 231,307 6.3:6.3'],
  [C['npo-all'].note, '199 جمعية أهلية، و22 صندوقاً عائلياً، و20 نادي هواة، و8 مؤسسات أهلية', Object.values(C['npo-all'].parts).join(), '199,22,20,8'],
  [C['res-fall'].note, 'من 279 إلى 247', change(...of(...C['res-fall'].of)) + ':' + C['res-fall'].value, '11.5:11.5'],
  [C['res-fall'].note, 'ويقابله في المملكة 14.1%', change(C['res-16'].sa, C['res-25'].sa) + ':' + C['res-fall'].sa, '14.1:14.1'],
  [C['res-23'].note, '133 ذكراً و122 أنثى', Object.values(C['res-23'].parts).join(), '133,122'],
  [C['res-25'].note, '131 ذكراً و116 أنثى', Object.values(C['res-25'].parts).join(), '131,116'],
  [C.home.note, '123 من الباحة، و64 من عسير، و39 من مكة المكرمة، و20 من مناطق أخرى أو غير مبيّنة', Object.values(C.home.parts).join(), '123,64,39,20'],
  [C.pwd.note, '7,733 ذكراً و7,119 أنثى', Object.values(C.pwd.parts).map(nf).join(' '), '7,733 7,119'],
  [C.pwd.note, 'وهم 1.32% من 1,123,010', (100 * C.pwd.value / C.pwd.sa).toFixed(2) + ' ' + nf(C.pwd.sa), '1.32 1,123,010'],
  [C['ss-rate'].note, 'قياساً إلى المستفيدين الأساسيين في 2022', (100 * C['ss-emp'].value / C['ss-22'].value).toFixed(1) + ':' + C['ss-rate'].value, '17.6:17.6'],
  [C['ss-rate'].note, 'وفي المملكة 18.0', (100 * C['ss-emp'].sa / C['ss-22'].sa).toFixed(1), '18.0'],
  [C['npo-growth'].note, 'من 134 إلى 199، بعدّ المجلس نفسه', change(...of(...C['npo-growth'].of)) + ':' + C['npo-growth'].value, '48.5:48.5'],
  [C['npo-26-11'].note, '5.87 لكل 10 آلاف نسمة', per(C['npo-26-11'].value, pop), '5.87'],
  [C['npo-ncnp'].note, '4.45 لكل 10 آلاف نسمة', per(C['npo-ncnp'].value, pop), '4.45'],
  [C['npo-696'].label, 'من 25 إلى 199', change(C['npo-15'].value, C['npo-26-11'].value) + ':' + C['npo-696'].show, '696.0:false'],
);
/* what holds for the whole file: [what, is, want] */
const FIELDS = ['id', 'topic', 'label', 'value', 'unit', 'period', 'source', 'ref', 'series', 'note', 'show'], names = r => r.map(x => x.id).join() || 'none';
const rules = [
  ['the ten governorates are those of the map', Object.keys(GOV).sort().join(), Object.keys(PL).sort().join()],
  ['their people add up to the region\'s', all('pop') + ':' + pop, '339174:339174'],
  ['their associations add up to the council\'s count, 2024 and 2026', [all('n24'), C['npo-24-9'].value, all('n26'), C['npo-26-11'].value].join(), '149,149,199,199'],
  ['associations per 10,000 people in each, 2026', Object.entries(GOV).map(([k, g]) => k + per(g.n26, g.pop)).join(' '), 'ba5.30 bj3.67 mk3.52 aq5.85 ql4.49 md12.49 qu8.68 bh7.74 gz7.20 hj13.18'],
  ['every figure has all its fields, a period and a source', names(CONTEXT.filter(r => FIELDS.some(k => !(k in r)) || !r.period || !r.source || !r.label)), 'none'],
  ['no two share a name', String(new Set(CONTEXT.map(r => r.id)).size), String(CONTEXT.length)],
  ['each belongs to a topic', names(CONTEXT.filter(r => r.topic !== 'all' && !D.names[r.topic])), 'none'],
  ['parts add up to their value', names(CONTEXT.filter(r => r.parts && Object.values(r.parts).reduce((a, b) => a + b, 0) !== r.value)), 'none'],
  ['one series, one unit: no computed share among counts', names(CONTEXT.filter(r => r.series && CONTEXT.some(q => q.series === r.series && q.unit !== r.unit))), 'none'],
  // HRSD Gov has «²» as an empty glyph and draws «·» on the baseline, like a full stop: neither the build nor the page's text shows it
  ['no character that the font leaves blank or draws as a full stop', names(CONTEXT.filter(r => /[²·]/.test([r.label, r.unit, r.period, r.source, r.ref, r.note].join(' ')))), 'none'],
  ['only one figure is kept unshown', names(CONTEXT.filter(r => !r.show)), 'npo-696'],
  ['figures the register also holds as events are there', [594, 1028, 644, 1113].map(i => BY.get(i)?.iso).join(), '2022-12-01,2026-08-22,2023-05-02,2026-12-09'],
];

/* what board 1's reading card and December's tooltip compute while the page runs: held here to the figures typed by hand from the approved
   register. That the page prints them is for desktop.mjs and phone.mjs to see */
const pair = v => sum(v, 'm') + ' of ' + v.length, dec = EV.filter(e => e.mo === 12), centre = (a, b) => { const v = EV.filter(e => e.c && e.y >= a && e.y <= b); return [v.length, sum(v, 'm'), v.filter(e => e.l === 'ce').length].join(); }, tracked = new Set(D.th.flatMap(t => t.ids));
const card = [
  ['events in a year, before 2019 and since', years(2016, 2018).toFixed(1) + ' ' + years(2019, 2026).toFixed(1), '10.3 26.4'],
  ['turning points in December, and in the other months', pair(dec) + ', ' + pair(EV.filter(e => e.mo !== 12)), '8 of 50, 46 of 192'],
  ['turning points where the emirate meets the ministry, and elsewhere', pair(cross) + ', ' + pair(rest), '23 of 64, 31 of 178'],
  ['the centre\'s events, their turning points and those it leads, to 2020 and since', centre(2016, 2020) + ' ' + centre(2021, 2026), '17,3,6 30,10,19'],
  ['turning points of the whole decade', pair(EV), '54 of 242'],
  ['events in tracked programmes', String(EV.filter(e => tracked.has(e.i)).length), '124'],
  ['each topic with a line has a figure that is shown, and of its own', Object.entries(LINE).filter(([t, id]) => !C[id]?.show || C[id].topic !== t).join() || 'none', 'none'],
];

/* board 2's lens «the emirate's role»: the events with no role named are shown in two groups, by who leads them. The same: held to figures typed by hand */
const none = EV.filter(e => e.r === 'r0'), own = none.filter(e => e.l === 'em'), others = none.filter(e => e.l !== 'em');
const lens = [
  ['turning points with no role named, where the emirate leads and where others do', pair(own) + ', ' + pair(others), '8 of 59, 21 of 104'],
  ['their shares as printed', [own, others].map(v => Math.round(100 * sum(v, 'm') / v.length)).join(), '14,20'],
  ['the two are all the events with no role named', own.length + others.length + ':' + none.length, '163:163'],
  ['seven of the others\' are meetings: they may not be called independent', String(sum(others, 'x')), '7'],
  ['others also lead 19 events with a role: the group\'s name has to say «no role»', String(EV.filter(e => e.l !== 'em' && e.r !== 'r0').length) + ':' + ROLE.r0o.includes('بلا دور'), '19:true'],
  ['the six groups and their sum', ['r1', 'r2', 'r3', 'r4'].map(r => EV.filter(e => e.r === r).length).concat(own.length, others.length).join('+') + '=' + EV.length + ':' + Object.keys(ROLE).join(), '20+12+37+10+59+104=242:r1,r2,r3,r4,r0e,r0o'],
];

/* board 3: what the map counts and computes while the page runs, held to figures typed by hand */
const named = EV.filter(e => e.p), bare = EV.filter(e => !e.p), rates = (ps, of, d) => ps.split(' ').map(p => `${p} ${(Math.round(of(p) / GOV[p].pop * 1e4 * 10 ** d) / 10 ** d).toFixed(d)}`).join(', '), stops = named.filter(e => e.e.includes(CARAVAN.name)).sort((a, b) => a.iso < b.iso ? -1 : 1), band = b => named.filter(e => GOV[e.p].band === b).length;
const map = [
  ['the events of the three bands, and their sum', ['السراة', 'تهامة', 'شرق السراة'].map(band).join('+') + '=' + named.length, '26+24+6=56'],
  ['the five groups of the dot chart, and their sum', (g => g.join('+') + '=' + g.reduce((a, b) => a + b))([named, bare.filter(e => !e.c && e.l === 'em'), bare.filter(e => e.c), bare.filter(e => !e.c && /^(br|mi)$/.test(e.l)), bare.filter(e => !e.c && /^(ot|ce)$/.test(e.l))].map(v => v.length)), '56+94+39+34+19=242'],
  ['the last of them holds none that the centre leads', String(bare.filter(e => !e.c && e.l === 'ce').length), '0'],
  ['the events for 10,000 people in nine governorates', rates('hj qu ql md mk bh aq bj gz', p => named.filter(e => e.p === p).length, 1), 'hj 5.8, qu 3.1, ql 2.2, md 2.0, mk 1.9, bh 1.9, aq 1.6, bj 1.2, gz 0.8'],
  ['the associations for 10,000 people in ten', rates('ba bj mk aq ql md qu bh gz hj', p => GOV[p].n26, 2), 'ba 5.30, bj 3.67, mk 3.52, aq 5.85, ql 4.49, md 12.49, qu 8.68, bh 7.74, gz 7.20, hj 13.18'],
  ['the places those figures are of', Object.entries(GOV).map(([p, g]) => `${p} ${g.pop} ${g.n26}`).join(', '), 'ba 90515 48, bj 51787 19, mk 48333 17, aq 37608 22, ql 31197 14, md 20010 25, qu 19586 17, bh 15496 12, gz 12506 9, hj 12136 16'],
  ['Raghadan has no rate: its events name Raghadan, its people are all of Baha', named.filter(e => e.p === 'ba').map(e => /رغدان/.test(e.e)).join() + ' ' + UNCOUNTED, 'true,true,true,true,true,true,true لا يُحسب'],
  ['the sources beside the map are those of the figures', [GOV_SOURCE.npo, 'الهيئة العامة للإحصاء'].every(s => MAPS.npo.includes(s)) && GOV_SOURCE.pop === 'الهيئة العامة للإحصاء، تعداد 2022' && MAPS.rate.includes('تعداد 2022، الهيئة العامة للإحصاء') && MAPS.npo.includes('تعداد 2022'), true],
  ['no fatha, no square and no middle dot in its words', [NONE, NPO_LEAD, SCARP, UNCOUNTED, ...READS.map(r => r[1]), ...GROUPS.map(g => g[1]), ...Object.values(MAPS).map(t => typeof t === 'function' ? t(4) : t), FT[2], B[2].p].filter(t => /[·²َ]/.test(t)).join(' | '), ''],
  ['the caravan\'s named stops, by date', stops.map(e => `${e.p} ${e.iso}`).join(', '), 'md 2023-12-01, aq 2023-12-09, ql 2023-12-21, hj 2023-12-30'],
  ['the stops it made: the register calls the last one named the eighth, and numbers two of the others', stops.map(e => e.e.match(/محطتها (\S+)/)?.[1] || '-').join() + ':' + CARAVAN.all, '-,الرابعة,السادسة,الثامنة:8'],
  ['its stops are shown together or not at all: one year, month, lead, topic, and none a turning point', String(new Set(stops.map(e => [e.y, e.mo, e.l, e.t, e.m, e.x, e.c].join())).size), '1'],
  ['the events that name the Tihama sector and no governorate: why an empty band gives no count', EV.filter(e => !e.p && /قطاع التهامي/.test(e.e)).map(e => e.i).sort((a, b) => a - b).join(), '328,1075'],
  ['the places of each band', ['السراة', 'تهامة', 'شرق السراة'].map(b => Object.keys(GOV).filter(p => GOV[p].band === b).sort().join()).join(' '), 'ba,bh,bj,md,qu gz,hj,mk,ql aq'],
];

/* board 4: its links, the curve by its two definitions, and the events that the cells and the points open, held to figures typed by hand */
const old = TH.filter(t => t.a <= 2019), ages = Array.from({ length: 8 }, (_, k) => k), counted = k => old.filter(t => t.z - t.a >= k || t.z >= 2025), exact = k => old.filter(t => t.ys.has(t.a + k)), grid = cells(D), lot = grid.reduce((t, c) => t + c.ev.length, 0);
const waves = [
  ['the links between appearances, and those of three years or more', gaps.length + ':' + gaps.filter(([a, b]) => b - a > 2).length, '61:11'],
  ['those eleven', gaps.filter(([a, b]) => b - a > 2).map(g => g.join('-')).sort().join(), '2018-2021,2019-2023,2019-2023,2019-2025,2019-2026,2020-2023,2020-2023,2020-2024,2022-2025,2022-2025,2023-2026'],
  ['the solid line: seen at that age or after it, or in 2025 or 2026', ages.map(k => counted(k).length).join(), '13,12,12,12,12,10,10,9'],
  ['the dotted line: seen at that very age', ages.map(k => exact(k).length).join(), '13,6,8,4,6,4,8,6'],
  ['the shares of the solid line as printed', ages.map(k => Math.round(100 * counted(k).length / old.length)).join(), '100,92,92,92,92,77,77,69'],
  ['«of them» is true: whoever is seen at an age is counted there', ages.every(k => exact(k).every(t => counted(k).includes(t))), true],
  ['the second half of the definition changes the last point alone, by two programmes of 2019 last seen in 2025', ages.map(k => counted(k).length - old.filter(t => t.z - t.a >= k).length).join() + ' ' + counted(7).filter(t => t.z - t.a < 7).map(t => t.a + '-' + t.z).join(), '0,0,0,0,0,0,0,2 2019-2025,2019-2025'],
  ['each of the thirteen could have come to the age of seven', Math.max(...old.map(t => t.a)) + 7, 2026],
  ['the filled cells of the matrix, and the events they open', grid.length + ':' + lot, '45:133'],
  ['an event of two programmes of one cohort is there once', grid.map(c => [c, D.th.filter(t => t.a === c.c).flatMap(t => t.ids).filter(i => BY.get(i).y === c.y).length]).filter(([c, all]) => all !== c.ev.length).map(([c, all]) => `${c.y} ${c.ev.length} of ${all}`).join(), '2019 9 of 10,2020 5 of 6,2021 4 of 5'],
  ['the events that the points open', points(D).map(v => v.length).join(), '84,83,83,83,83,78,78,74'],
  ['no fatha, no square and no middle dot in its words', [COHORT.name(2019, 8), COHORT.cell(2019, 2020), COHORT.seen(4, 8), ...ages.flatMap(k => [COHORT.share(9, 13, k), COHORT.says(9, 13, 6, k), COHORT.list(9, 13, 6, k)]), HTML.match(/<section class="board" id="b3">[\s\S]*?<\/section>/)[0]].filter(t => /[·²\u064E]/.test(t)).length, 0],
];

/* board 5's plans: neither events.json nor its table holds them. They come from the workbook that the board's footer names («ملف تحليل القطاع التنموي»), its sheet
   «المؤشرات الاستراتيجية», read on 2026-12-25; the rows beside them are those of the register's workbook, the whole list of 1,107, that say the same. Typed by hand from
   there, so that a slip in copy.js does not pass unseen. The register's row 850 has the 1,300 without «or more», and its row 759, of the approved list, says «تجارب» */
const SHEET = [
  ['استراتيجية الإمارة، 2024', '11 هدفاً، 23 مؤشراً، 24 مبادرة، 81 مشروعاً', 767], ['الخطة التشغيلية، 2024', '23 إدارة، 59 هدفاً، 94 مبادرة', 707],
  ['المرصد الحضري، 2025', '500 مؤشر رئيس أو أكثر، 1,300 مؤشر فرعي أو أكثر، 17 قطاعاً تنموياً', 850],
  ['مبادرات أخرى، 2021 2026', '22 مليون ريال لاستراتيجية عمرانية في 30 شهراً، 100 مستفيد من التوطين بالاستثمار الاجتماعي، ثم 100 عقد، 4 تجارب في ملتقى الإمارات 2024، و3 مبادرات في 2026', '431, 807, 838, 759, 1005'],
], printed = [...PLANS.units, ...PLANS.figures].map(([t, sub, a]) => [`${t}، ${sub.match(/\d{4}/g).join(' ')}`, a.map(([k, l]) => k + ' ' + l).join('، ')]);
const by = f => EV.reduce((o, e) => { const k = f(e); o[k] = (o[k] || 0) + 1; return o; }, {}), src = by(e => e.s), official = EV.filter(e => OFFICIAL.includes(e.s)).length, classes = X.map(r => [...r.k.matchAll(/([^،()]+) \((\d+)\)/g)].map(a => +a[2]));
const lensed = [
  ...SHEET.map(([t, a, row], i) => [`the plans, «${t}» (register: ${row})`, printed[i]?.join(': '), `${t}: ${a}`]), ['no plan besides them', printed.length, SHEET.length],
  ['the two of them that are events of the approved list', [759, 1005].map(i => BY.get(i)).map(e => `${e.y} ${/بأربع تجارب/.test(e.e) ? '4 تجارب' : /ثلاث مبادرات/.test(e.e) ? '3 مبادرات' : '?'}`).join(), '2024 4 تجارب,2026 3 مبادرات'],
  ['the meetings of the emirate and the ministry in the register, by year: what the card\'s button counts', X.map(r => EV.filter(e => e.x && e.y === r.y).length).join(), '2,2,1,8,6,4,5,11,6,13,6'],
  ['which is another count than the board\'s own', X.map(r => r.x).join() + ' ' + MEET.note, '5,4,3,2,5,3,4,8,9,8,8 حصر مستقل عن جدول هذه اللوحة'],
  ['three leading classes for every year, largest first, and the largest of all', classes.every(v => v.length === 3 && v[0] >= v[1] && v[1] >= v[2]) + ':' + Math.max(...classes.flat()), 'true:7'],
  ['the official sources, event by event', OFFICIAL.map(s => `${s} ${src[s]}`).join(', '), 'Emara_Albaha 143, HRSD_SA 5, SPAregions 4, واس 3, hrsd.gov.sa 3, Ahmed_S_Alrajhi 1'],
  ['the events under each badge', `${SOURCE[1]} ${official}, ${SOURCE[0]} ${EV.length - official}`, 'مصدر رسمي 159, مصدر علني آخر 83'],
  ['no fatha, no square and no middle dot in its words', [CLASSES, MEET.button(6), MEET.note, MEET.list(2024), FIND.find, FIND.points(54), FIND.shown(12, 242), FIND.none, ...SOURCE, ...printed.flat(), HTML.match(/<section class="board" id="b4">[\s\S]*?<\/section>/)[0]].filter(t => /[·²\u064E]/.test(t)).join(' | '), ''],
];

let bad = slips.length;
console.log(slips.length ? 'FAIL  the data part from the approved register: ' + slips.join('; ') : 'ok    the data meet the totals of the approved register, group by group and year by year');
for (const [copy, says, is, want] of checks) {
  const quoted = copy.includes(says), ok = quoted && is === want;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  «${says.replace(/<[^>]+>/g, '')}»` + (ok ? '' : quoted ? `: the data gives ${is}, the copy says ${want}` : ': this phrase is no longer in the copy; update the check'));
}
for (const [what, is, want] of rules) { const ok = is === want; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'}  context: ${what}${ok ? '' : `: ${is}, not ${want}`}`); }
for (const [what, is, want] of card) { const ok = is === want; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'}  reading card: ${what}${ok ? '' : `: ${is}, not ${want}`}`); }
for (const [what, is, want] of lens) { const ok = is === want; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'}  the emirate's role: ${what}${ok ? '' : `: ${is}, not ${want}`}`); }
for (const [what, is, want] of map) { const ok = is === want; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'}  the map: ${what}${ok ? '' : `: ${is}, not ${want}`}`); }
for (const [what, is, want] of waves) { const ok = is === want; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'}  the waves: ${what}${ok ? '' : `: ${is}, not ${want}`}`); }
for (const [what, is, want] of lensed) { const ok = is === want; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'}  board 5 and the window: ${what}${ok ? '' : `: ${is}, not ${want}`}`); }
const wrong = checks.filter(([copy, says, is, want]) => !copy.includes(says) || is !== want).length;
console.log(`\n${bad ? 'FAIL' : 'PASS'}: ${checks.length - wrong} of ${checks.length} quoted figures agree with the data, and ${rules.length} rules of the context figures, ${card.length} of the reading card, ${lens.length} of the emirate's role, ${map.length} of the map, ${waves.length} of the waves and ${lensed.length} of board 5 and the window were read.`);
console.log('Not in src/data: the cover\'s 3,428 posts, and board 5\'s plans, held to a table typed by hand from their workbook.');
process.exit(bad ? 1 : 0);
