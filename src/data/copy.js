/* The boards' copy and labels, kept apart from the drawing code.
   A number written in prose here is checked against src/data/events.json by tools/verify/check-copy.mjs. */
import { ltr, pc, nf, cnt, pts, form, runs } from '../scripts/core/format.js';

export const MO = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
export const LEAD = { em: 'الإمارة', br: 'فرع الوزارة ووحداته', ce: 'مركز التأهيل الشامل', ot: 'جمعيات وجهات أخرى', mi: 'الوزارة والوزير' };
/* the events in which the register names no role of the emirate are read by who leads them (r0e, r0o). The second name says «no role» as
   well: others also lead 19 events in which the emirate has one */
export const ROLE = { r1: 'أطلقته الإمارة', r2: 'شاركت فيه', r3: 'رعته', r4: 'أشرفت عليه', r0e: 'تتصدره الإمارة، بلا دور موسوم', r0o: 'تتصدره جهات أخرى، بلا دور موسوم' };
export const CROSS = { 1: 'تلتقي فيها الإمارة بالوزارة', 0: 'بقية الأحداث' };

/* boards: n = the nav label, h = the headline, p = the lead paragraph */
export const B = [
 { n: 'العقد في شاشة', h: 'تضاعف المرصود من أحداث التنمية منذ 2019، وديسمبر وحده يحمل خُمسها', p: 'من نحو 10 أحداث في السنة قبل 2019 إلى نحو 26 بعدها. اضغط شهراً أو موضوعاً أو جهة، فتتغير اللوحة كلها معه.' },
 { n: 'مسار التحول', h: '', p: 'كل خيط مجموعة أحداث، وسُمكه عددها. البرتقالي أحداث صارت نقاطاً فارقة، من مصدرها إلى موضوعها.' },
 { n: 'خارطة المحافظات', h: 'المخواة أكثر المحافظات ذكراً في العقد كله، وغامد الزناد أقلها: حدث واحد باسمها', p: 'كل نقطة حدث ذُكر فيه اسم المكان أو جمعية أو مكتب فيه. شغّل السنوات لترى متى ظهر اسم كل مكان.' },
 { n: 'أفواج البرامج', h: 'فوج 2019 هو الأكبر: 8 برامج وشراكات، ظهرت 5 منها مجدداً في 2025 أو 2026', p: 'الفوج هو البرامج التي ظهرت أول مرة في السنة نفسها. بدّل الترتيب لتبدأ كلها من خط واحد وتقارن أعمارها.' },
 { n: 'عدسة الإمارة', h: 'منذ 2023 صارت الوزارة حاضرة في ' + pc(33, 77) + ' من أحداث الإمارة، بعد ' + pc(26, 96) + ' قبلها', p: 'من ملف Excel: رصد حساب الإمارة على منصة X. مجالات التركّز فيه: التوطين و«هدف»، وذوو الإعاقة ومركز التأهيل، وكبار السن و«إكرام»، والوصول الميداني والرقمي. اضغط سنة لتفاصيلها.' },
];
const SRC = 'المصدر: سجل التحولات الموحد، نسخة ' + ltr('22/12/2026') + ' م: 242 حدثاً في قطاع التنمية بالمنطقة حتى ' + ltr('9/12/2026') + ' م. الأعداد لما رُصد، لا لحجم العمل.', RULE = ' وزادت على النسخة السابقة (206) بمراجعة قاعدة الاختيار، لا بنمو العمل.', ED = ' النقطة الفارقة تصنيف تحريري في السجل.', LD = ' المتصدر أول جهة يذكرها السجل، و143 حدثاً مصدرها حساب الإمارة.';
/* the footer of each board */
export const FT = [SRC + RULE + ED + LD, SRC + ED + LD + ' النسب وصف لا إثبات سبب.',
 SRC + RULE + ' المواقع تقريبية من ويكيبيديا، والنطاقات الثلاثة تقريبية للعرض، لا حدود إدارية.',
 'المصدر: سجل التحولات الموحد، 21 برنامجاً وشراكة متتبعة في أحداث القطاع. البداية أول ظهور في السجل، والغياب عنه لا يعني التوقف.',
 'المصدر: ملف تحليل القطاع التنموي، من يناير 2016 إلى نوفمبر 2026. حصر مستقل عن سجل القطاع في اللوحات الأخرى، فلا تُجمع أرقامهما. يذكر غلاف التقرير 3,428 منشوراً، ومجموع جدوله 3,398.'];

/* the phone view's last button, after each board */
export const NEXT = { next: 'اللوحة التالية', first: 'اللوحة الأولى' };
/* what the page answers when the link to the selection has been copied, or could not be */
export const SHARE = { done: 'نُسخ رابط العرض', failed: 'تعذّر نسخ الرابط' };

/* the filter bar */
export const KINDS = [['all', 'كل الأحداث'], ['m', 'نقاط فارقة'], ['x', 'التقاء الإمارة بالوزارة'], ['c', 'تخص المركز']];
export const AGES = [['0', 'بالسنة الميلادية'], ['1', 'بعمر البرنامج']];
export const ALL_TOPICS = 'كل الموضوعات', ALL_EVENTS = 'كل أحداث القطاع';
/* the KPI labels; the third field marks the orange one */
export const KPI = {
  events: [['أحداث معروضة'], ['نقاط فارقة', 1], ['التقاء إمارة ووزارة'], ['تخص مركز التأهيل']],
  cohorts: [['برنامجاً وشراكة'], ['ظهرت في 2025 أو 2026'], ['لم تظهر بعد 2024']],
  emirate: [['منشوراً مفحوصاً'], ['حدثاً موثقاً'], ['تقاطعاً مع الوزارة', 1]],
};

/* board 1: what a month's tooltip adds to its own events */
export const MONTH = { rest: (k, n) => ` بقية الأشهر: ${k} من ${n} (${pc(k, n)}).`, mean: v => ` متوسط الشهر ${ltr(v)}.`, partial: ' ديسمبر 2026 غير مكتمل.' };

/* board 1, the reading card. Under ten events a share says nothing: the counts stand alone. The difference is taken between the two shares as printed */
const part = (k, n) => n < 10 ? `${k} من ${n}` : `<b>${pc(k, n)}</b> (${k} من ${n})`, whole = (k, n) => Math.round(100 * k / n);
const by = d => d === 1 ? 'بنقطة مئوية واحدة' : d === 2 ? 'بنقطتين مئويتين' : 'بـ' + form(d, '', '', 'نقاط مئوية', 'نقطة مئوية', 'نقطة مئوية');
export const SAYS = {
  none: 'لا أحداث بهذا الاختيار. امسح الاختيار للعودة.',
  pace: (a, b) => `المرصود في السنة: <b>${ltr(a)}</b> قبل 2019، ثم <b>${ltr(b)}</b> منذ 2019.`,
  december: (n, all, k) => `<b>ديسمبر</b>: ${cnt(n)} (${pc(n, all)})، منها ${pts(k)} (${pc(k, n)}).`,
  meeting: (k, n, q, r) => `النقاط الفارقة <b>${pc(k, n)}</b> حين تلتقي الإمارة بالوزارة (${k} من ${n})، و<b>${pc(q, r)}</b> في بقية الأحداث (${q} من ${r}).`,
  centre: (a, b, n, k, lead) => `من ${a} إلى ${b}: ${cnt(n)}، منها ${pts(k)}، وتصدّر المركز ${lead}.`,
  /* k turning points of n events, beside the decade's q of r */
  points: (k, n, q, r) => { const d = whole(k, n) - whole(q, r); return !k ? 'لا نقاط فارقة في هذا الاختيار' + (n < 10 ? '.' : `، ونصيبها في العقد كله ${pc(q, r)}.`) : n < 10 ? `النقاط الفارقة: ${part(k, n)}.`
    : `نصيب النقاط الفارقة: ${part(k, n)}` + (n === r ? '.' : !d ? '، وهو نصيبها في العقد كله.' : `، ${d > 0 ? 'أعلى' : 'أدنى'} من العقد كله (${pc(q, r)}) ${by(Math.abs(d))}.`); },
  tracked: (k, n) => `في برامج متتبعة: ${part(k, n)}.`,
  /* an official figure in one line, from its record: the label names what is counted, so the unit is left to the window */
  official: r => r.label + (r.value == null ? '' : ': ' + ltr(nf(r.value) + (r.unit === '%' ? '%' : ''))) + ` (${r.source}، ${runs(r.period)}).`,
};

/* the window of official figures: the name of the group that belongs to no one topic */
export const REGION = 'منطقة الباحة';

/* board 2: the three reading lenses */
export const LENS = { l: { n: 'من يتصدر الحدث', o: LEAD, h: 'الوزارة تتصدر 11 حدثاً فقط، لكن 8 منها نقاط فارقة', r: 'نسبة النقاط الفارقة بحسب المتصدر' },
 x: { n: 'التقاء الإمارة بالوزارة', o: CROSS, ord: ['1', '0'], h: 'النقاط الفارقة ' + pc(23, 64) + ' من لقاءات الإمارة بالوزارة، و' + pc(31, 178) + ' من بقية الأحداث', r: 'نسبة النقاط الفارقة بحسب الالتقاء' },
 r: { n: 'دور الإمارة', o: ROLE, h: 'ما تطلقه الإمارة أو تشارك فيه يتحول أكثر مما ترعاه', r: 'نسبة النقاط الفارقة بحسب دور الإمارة' } };

/* board 3: places [label, latitude, longitude] */
export const PL = { ba: ['رغدان بالباحة', 20.0125, 41.4653], mk: ['المخواة', 19.7833, 41.4333], bj: ['بلجرشي', 19.8594, 41.5572], qu: ['القرى', 20.2335, 41.3629], hj: ['الحجرة', 20.2333, 41.05], aq: ['العقيق', 20.2685, 41.6494], ql: ['قلوة', 20, 41.0833], md: ['المندق', 20.1833, 41.2333], bh: ['بني حسن', 20.0581, 41.3631], gz: ['غامد الزناد', 19.5984, 41.5284] };

/* under a place that no shown event names: the name is missing, not the work */
export const NONE = 'لا حدث باسمها';
/* the line between the Sarat and Tihama; the bands' own names are in GOV (context.js) */
export const SCARP = 'جرف السراة';
/* the caravan whose named stops the map joins when its topic is chosen. all = the stops it is known to have made: the register calls the last one named the eighth, and names none after it */
export const CARAVAN = { name: 'قافلة نماء الباحة', topic: 'g', all: 8 };
/* the five groups of the dot chart, in the order they are drawn (group(), map.js): no event is in two of them */
export const GROUPS = [['p', 'ذُكر فيها اسم المكان'], ['em', 'بلا اسم مكان، تتصدرها الإمارة'], ['c', 'بلا اسم مكان، تخص مركز التأهيل'], ['br', 'بلا اسم مكان، يتصدرها الفرع أو الوزارة'], ['ot', 'بلا اسم مكان، تتصدرها جمعيات وجهات أخرى']];
/* the three readings of the map, and the words beside it under each */
export const READS = [['n', 'الأحداث المسمّاة'], ['pop', 'لكل 10 آلاف نسمة'], ['npo', 'الجمعيات الأهلية 2026']];
/* Raghadan's rate; and the lead paragraph over the associations, for the headline and «every dot is an event» speak of the events */
export const UNCOUNTED = 'لا يُحسب';
export const NPO_LEAD = 'العنوان عن الأحداث المسمّاة، والخارطة الآن للجمعيات الأهلية: مساحة كل دائرة بعدد جمعيات المحافظة.';
export const MAPS = {
  events: 'كل نقطة حدث، والبرتقالية نقطة فارقة.',
  rate: 'بين القوسين: أحداث العقد لكل 10 آلاف نسمة (تعداد 2022، الهيئة العامة للإحصاء). الأعداد من 1 إلى 9، فحدث واحد يغيّر المعدل. ومعدل رغدان لا يُحسب: المسمّى رغدان وحدها، والسكان للباحة كلها.',
  some: 'المعدل للعقد كله. المعروض الآن أعداد اختيارك وحدها.',
  npo: '199 جمعية في نوفمبر 2026، وبين القوسين لكل 10 آلاف نسمة (تعداد 2022). المصدر: مجلس الجمعيات الأهلية عبر واس، والهيئة العامة للإحصاء. أرقام رسمية مستقلة، لا تُجمع مع أعداد الأحداث ولا تتبع الاختيار.',
  caravan: n => `القوس: ${CARAVAN.name}، ${n} محطات مذكورة بأسمائها من ${CARAVAN.all}، بترتيب تواريخها في ديسمبر 2023 لا بطريق سيرها.`,
};

/* board 4. A cell of the matrix, then a point of the curve: v programmes of n counted at the age k, o of them in the events of that very age.
   «Counted» is the solid line's definition, written in the card's title and key: seen at that age or after it, or in 2025 or 2026 */
const AGE = k => k ? 'بعد ' + form(k, 'سنة', 'سنتين', 'سنوات', 'سنة', 'سنة') : 'عند البداية', EXACT = (o, k) => k ? `وظهر ${o} منها في هذا العمر بعينه` : '';
export const COHORT = {
  name: (c, n) => `فوج ${c}، ${form(n, 'برنامج واحد', 'برنامجان', 'برامج', 'برنامجاً', 'برنامج')}`,
  cell: (c, y) => `فوج ${c}، سنة ${y}`, seen: (v, n) => `ظهر ${v} من ${n}`,
  share: (v, n, k) => `${pc(v, n)} ${AGE(k)}`,
  says: (v, n, o, k) => `${v} من ${n} ظهرت في هذا العمر أو بعده، أو في 2025 أو 2026.` + (k ? ` ${EXACT(o, k)}.` : ''),
  list: (v, n, o, k) => `كل أحداث ${form(v, 'برنامج واحد', 'برنامجين', 'برامج', 'برنامجاً', 'برنامج')} من ${n} ${AGE(k)}` + (k ? `، ${EXACT(o, k)}` : ''),
};

/* board 5: the button that leads from the year's card to the register's own events, and the title of the list it opens. The register is
   another count than the board's: the note under the button says so */
export const MEET = { button: n => `التقاء الإمارة بالوزارة في سجل القطاع (${n})`, note: 'حصر مستقل عن جدول هذه اللوحة', list: y => `التقاء الإمارة بالوزارة في سجل القطاع، ${y}` };
export const CLASSES = 'أبرز التصنيفات';

/* the window of events: what sifts it, and what it says of a source. OFFICIAL = the accounts and sites of the emirate, the ministry, its
   minister and the Saudi Press Agency, as events.json names them (e.s) */
export const FIND = { find: 'ابحث في الأحداث', points: n => `النقاط الفارقة (${n})`, shown: (k, n) => `المعروض: ${k} من ${n}`, none: 'لا حدث يطابق البحث' };
export const OFFICIAL = ['Emara_Albaha', 'HRSD_SA', 'SPAregions', 'واس', 'hrsd.gov.sa', 'Ahmed_S_Alrajhi'], SOURCE = ['مصدر علني آخر', 'مصدر رسمي'];

/* the printing of the five boards (print.js): the button in the top bar, and the link that stands in its place inside a frame */
export const PRINT = { all: 'طباعة اللوحات الخمس', open: 'افتح الصفحة للطباعة' };

/* board 5: the emirate's published plans. Units are drawn one square each. These figures come from the analysis workbook that the board's
   footer names (its sheet «المؤشرات الاستراتيجية»), and the register holds each of them among the rows outside the approved list of 242, but for
   the forum's two, which are in it. check-copy.mjs holds them to a table typed by hand, each with its rows */
export const PLANS = {
  units: [
    ['استراتيجية الإمارة', 'أُطلقت في 2024، كل مربع وحدة', [[11, 'هدفاً'], [23, 'مؤشراً'], [24, 'مبادرة'], [81, 'مشروعاً']]],
    ['الخطة التشغيلية', 'في 2024، كل مربع وحدة', [[23, 'إدارة'], [59, 'هدفاً'], [94, 'مبادرة']]],
  ],
  figures: [
    ['المرصد الحضري', 'في 2025', [['500', 'مؤشر رئيس أو أكثر'], ['1,300', 'مؤشر فرعي أو أكثر'], ['17', 'قطاعاً تنموياً']]],
    ['مبادرات أخرى', 'من 2021 إلى 2026', [['22', 'مليون ريال لاستراتيجية عمرانية في 30 شهراً'], ['100', 'مستفيد من التوطين بالاستثمار الاجتماعي، ثم 100 عقد'], ['4', 'تجارب في ملتقى الإمارات 2024، و3 مبادرات في 2026']]],
  ],
};
