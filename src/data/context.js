/* Official figures for context, each with its period and the body that issued it. They stand on their own: they are never added
   to the counts of events, and the page says so above them. A line is drawn, or a change computed, only inside one `series`;
   two series of the same thing are two ways of counting it. tools/verify/check-copy.mjs recomputes every sum, share and
   density below from the figures here.
     value  the figure (null for a dated decision)      sa     the same figure for the whole Kingdom
     parts  what the value is made of; they add up to it  show   false: kept on file, never shown
     base   the two counts a share is made of: the share is the first over the second
     of     the two figures of one series a change is computed from; the change itself is in no series, so no line takes it in */
const GASTAT = 'الهيئة العامة للإحصاء', OPEN = 'البيانات المفتوحة للوزارة', COUNCIL = 'مجلس الجمعيات الأهلية عبر واس', REG = 'سجل التحولات الموحد';
const MOSA = 'تقرير وزارة الشؤون الاجتماعية 1436/1437هـ', NCNP = 'المركز الوطني لتنمية القطاع غير الربحي', EMARA = 'حساب إمارة الباحة على منصة X';

export const CONTEXT = [
  /* the region */
  { id: 'pop', topic: 'all', label: 'سكان المنطقة', value: 339174, unit: 'نسمة', sa: 32175224, period: 'تعداد 2022', source: GASTAT, ref: 'تعداد السعودية 2022', series: 'POP-CENSUS22', note: '1.05% من سكان المملكة، وعددهم 32,175,224.', show: true },
  { id: 'elder', topic: 'all', label: 'نسبة إعالة المسنين', value: 6.3, unit: '%', base: [14543, 231307], period: '2022', source: GASTAT + ' عبر DataSaudi', ref: 'تعداد السعودية 2022، datasaudi.sa', series: null, note: 'من هم في 65 سنة فأكثر (14,543) إلى من هم بين 15 و64 سنة (231,307).', show: true },
  { id: 'net', topic: 'all', label: 'استخدام الإنترنت', value: 98.8, unit: '%', period: '2026', source: GASTAT, ref: 'نفاذ واستخدام تقنية المعلومات والاتصالات للأسر والأفراد 2026، جدول 6', series: null, note: 'من الأفراد في الفئة العمرية 15 إلى 74 سنة. وكانت 98.1% في 2025.', show: true },
  { id: 'npo-all', topic: 'all', label: 'الكيانات غير الربحية', value: 249, unit: 'كياناً', parts: { 'جمعية أهلية': 199, 'صندوقاً عائلياً': 22, 'نادي هواة': 20, 'مؤسسات أهلية': 8 }, period: 'نوفمبر 2026', source: COUNCIL, ref: 'N2732502', series: null, note: '199 جمعية أهلية، و22 صندوقاً عائلياً، و20 نادي هواة، و8 مؤسسات أهلية.', show: true },

  /* the comprehensive rehabilitation centre. The award, the medical sections and infection control are three different measures:
     no order and no trend among them. The source gives no reason for the fall in residents, and none is offered */
  { id: 'res-16', topic: 'c', label: 'المقيمون في المركز', value: 279, unit: 'مستفيداً', sa: 7451, period: '2016', source: 'التقرير السنوي للوزارة 2016', ref: '', series: 'CRC-RES', note: 'وفي المملكة 7,451.', show: true },
  { id: 'res-18', topic: 'c', label: 'المقيمون في المركز', value: 274, unit: 'مستفيداً', period: '2018', source: 'كراسة الإسناد الوزارية 1439هـ', ref: '', series: 'CRC-RES', note: 'وطاقة المبنى في الكراسة 350.', show: true },
  { id: 'res-23', topic: 'c', label: 'المقيمون في المركز', value: 255, unit: 'مستفيداً', parts: { 'ذكراً': 133, 'أنثى': 122 }, period: '2023', source: 'رصد مركز التأهيل الشامل', ref: '', series: 'CRC-RES', note: '133 ذكراً و122 أنثى.', show: true },
  { id: 'res-25', topic: 'c', label: 'المقيمون في المركز', value: 247, unit: 'مستفيداً', sa: 6401, parts: { 'ذكراً': 131, 'أنثى': 116 }, period: '2025', source: OPEN, ref: 'bdf9d5f6', series: 'CRC-RES', note: '131 ذكراً و116 أنثى. وفي المملكة 6,401.', show: true },
  { id: 'res-fall', topic: 'c', label: 'انخفاض عدد المقيمين', value: 11.5, unit: '%', sa: 14.1, period: 'من 2016 إلى 2025', source: 'محسوب من التقرير السنوي للوزارة 2016 والبيانات المفتوحة للوزارة', ref: 'bdf9d5f6', series: null, of: ['res-16', 'res-25'], note: 'من 279 إلى 247. ويقابله في المملكة 14.1%. ولا يذكر المصدر سبباً.', show: true },
  { id: 'home', topic: 'c', label: 'المناطق المسجلة للمستفيدين', value: 246, unit: 'مستفيداً مسجلاً', parts: { 'الباحة': 123, 'عسير': 64, 'مكة المكرمة': 39, 'مناطق أخرى أو غير مبيّنة': 20 }, period: '2025', source: OPEN, ref: 'c39b431a', series: 'CRC-ORIGIN', note: '123 من الباحة، و64 من عسير، و39 من مكة المكرمة، و20 من مناطق أخرى أو غير مبيّنة.', show: true },
  { id: 'award', topic: 'c', label: 'جائزة التميز: نسبة الأداء', value: 83, unit: '%', period: '2022', source: REG, ref: 'الحدث 594', series: null, note: 'نسبة أداء تجاوزت 83%.', show: true },
  { id: 'med', topic: 'c', label: 'أداء الأقسام الطبية', value: 90.96, unit: '%', period: 'النصف الأول 2025', source: 'إدارة سلامة المستفيدين بالوزارة', ref: '', series: null, note: '', show: true },
  { id: 'ipc', topic: 'c', label: 'تطبيق معايير مكافحة العدوى', value: 97.5, unit: '%', period: '2025', source: 'تكريم المراكز المتميزة 2025، فرع الوزارة', ref: '', series: null, note: '', show: true },
  { id: 'iso', topic: 'c', label: 'شهادة ISO 9001:2015', value: null, unit: '', period: '22/8/2026', source: REG, ref: 'الحدث 1028', series: null, note: '', show: true },

  /* disability: the registered, not a prevalence */
  { id: 'pwd', topic: 'd', label: 'الأشخاص ذوو الإعاقة المسجلون لدى الوزارة', value: 14852, unit: 'شخصاً', sa: 1123010, parts: { 'ذكراً': 7733, 'أنثى': 7119 }, period: '2025', source: OPEN, ref: '2b68a3fb', series: 'PWD-REG', note: '7,733 ذكراً و7,119 أنثى. وهم 1.32% من 1,123,010 مسجلين في المملكة.', show: true },

  /* social security: three series that are not joined */
  { id: 'ss-base', topic: 's', label: 'منصرفات الضمان الاجتماعي', value: 644.38, unit: 'مليون ريال', period: '1436/1437هـ', source: MOSA, ref: '', series: 'SS-MOSA', note: '28,574 حالة قائمة، و3,760 جديدة، و54,058 في البرامج المساندة.', show: true },
  { id: 'ss-22', topic: 's', label: 'المستفيدون الأساسيون من الضمان', value: 8891, unit: 'مستفيداً', sa: 594746, period: '2022', source: OPEN, ref: '248a0cab', series: 'SS-2022', note: 'وفي المملكة 594,746. والنفقات 395.6 مليون ريال.', show: true },
  { id: 'ss-emp', topic: 's', label: 'مستفيدو الضمان الذين جرى تمكينهم', value: 1566, unit: 'مستفيداً', sa: 107010, period: '2024', source: 'الوزارة عبر صحيفة الوطن', ref: '1159602', series: 'EMP-SS', note: 'وفي المملكة 107,010.', show: true },
  { id: 'ss-rate', topic: 's', label: 'التمكين لكل 100 مستفيد أساسي', value: 17.6, unit: 'لكل 100', sa: 18.0, period: 'التمكين في 2024', source: 'محسوب من بيانات الوزارة', ref: '1159602، 248a0cab', series: null, note: 'قياساً إلى المستفيدين الأساسيين في 2022. وفي المملكة 18.0.', show: true },

  /* the non-profit sector: three sources, three ways of counting */
  { id: 'npo-15', topic: 'n', label: 'الجمعيات الخيرية بعدّ الوزارة', value: 25, unit: 'جمعية', sa: 721, period: '2015', source: MOSA, ref: '', series: 'NPO-MOSA', note: 'وفي المملكة 721. ومعها 26 لجنة تنمية.', show: true },
  { id: 'npo-23', topic: 'n', label: 'الجمعيات الأهلية بعدّ مجلسها', value: 134, unit: 'جمعية', period: 'نوفمبر 2023', source: COUNCIL, ref: 'N2004192', series: 'NPO-COUNCIL', note: '', show: true },
  { id: 'npo-24-5', topic: 'n', label: 'الجمعيات الأهلية بعدّ مجلسها', value: 144, unit: 'جمعية', period: 'مايو 2024', source: COUNCIL, ref: 'N2108497', series: 'NPO-COUNCIL', note: '56% منها تحت إشراف الوزارة.', show: true },
  { id: 'npo-24-9', topic: 'n', label: 'الجمعيات الأهلية بعدّ مجلسها', value: 149, unit: 'جمعية', period: 'سبتمبر 2024', source: COUNCIL, ref: 'N2174118', series: 'NPO-COUNCIL', note: '', show: true },
  { id: 'npo-26-1', topic: 'n', label: 'الجمعيات الأهلية بعدّ مجلسها', value: 188, unit: 'جمعية', period: 'يناير 2026', source: COUNCIL, ref: 'fananews.com', series: 'NPO-COUNCIL', note: '', show: true },
  { id: 'npo-26-11', topic: 'n', label: 'الجمعيات الأهلية بعدّ مجلسها', value: 199, unit: 'جمعية', period: 'نوفمبر 2026', source: COUNCIL, ref: 'N2732502', series: 'NPO-COUNCIL', note: '5.87 لكل 10 آلاف نسمة.', show: true },
  { id: 'npo-growth', topic: 'n', label: 'زيادة الجمعيات الأهلية في ثلاث سنوات', value: 48.5, unit: '%', period: 'من نوفمبر 2023 إلى نوفمبر 2026', source: COUNCIL, ref: 'N2004192، N2732502', series: null, of: ['npo-23', 'npo-26-11'], note: 'من 134 إلى 199، بعدّ المجلس نفسه.', show: true },
  { id: 'npo-ncnp', topic: 'n', label: 'الجمعيات بعدّ المركز الوطني', value: 151, unit: 'جمعية', period: 'سبتمبر 2024', source: NCNP, ref: '', series: 'NPO-NCNP', note: '4.45 لكل 10 آلاف نسمة، وفي المملكة 1.35. والباحة الأولى بين المناطق الثلاث عشرة.', show: true },
  /* right as arithmetic, wrong as a statement: it sets the council's count of associations against the ministry's count of charities */
  { id: 'npo-696', topic: 'n', label: 'من 25 إلى 199', value: 696, unit: '%', period: 'من 2015 إلى 2026', source: 'عدّان مختلفان', ref: '', series: null, note: 'يقيس عدّ مجلس الجمعيات على عدّ الوزارة للجمعيات الخيرية.', show: false },
  { id: 'jobs-24', topic: 'n', label: 'عقود عمل لشباب وشابات في القطاع غير الربحي', value: 100, unit: 'عقد', period: '2024', source: EMARA, ref: 'السجل، الحدث 807', series: null, note: 'مدة العقد سنتان، ضمن «التوطين بالاستثمار الاجتماعي».', show: true },
  { id: 'jobs-25', topic: 'n', label: 'مذكرة لتوفير عقود عمل في الجمعيات', value: 100, unit: 'عقد', period: '2025', source: EMARA, ref: 'السجل، الحدث 838', series: null, note: 'مذكرة تعاون، وهي بند مستقل عن عقود 2024.', show: true },

  /* the branch: a timeline of decisions */
  { id: 'b-2016', topic: 'b', label: 'دمج وزارتي العمل والشؤون الاجتماعية', value: null, unit: '', period: '7/5/2016', source: 'الأمر الملكي أ/133', ref: 'السجل، الحدث 12', series: null, note: '', show: true },
  { id: 'b-2020-2', topic: 'b', label: 'ضم وزارة الخدمة المدنية، وتعديل اسم الوزارة', value: null, unit: '', period: '25/2/2020', source: 'الأمر الملكي أ/455', ref: 'السجل، الحدث 329', series: null, note: '', show: true },
  { id: 'b-2020-5', topic: 'b', label: 'ضم فروع الخدمة المدنية إلى فروع الوزارة، ومنها الباحة', value: null, unit: '', period: '31/5/2020', source: 'حساب الوزارة على منصة X', ref: 'السجل، الحدث 360', series: null, note: '', show: true },
  { id: 'b-2023', topic: 'b', label: 'تدشين مقر الفرع', value: null, unit: '', period: '2/5/2023', source: 'واس', ref: 'السجل، الحدث 644', series: null, note: 'نحو 21 مليون ريال و8,400 متر مربع.', show: true },
  { id: 'b-2026', topic: 'b', label: 'خمس شهادات دولية ضمن مشروع الجاهزية المؤسسية', value: null, unit: '', period: '9/12/2026', source: EMARA, ref: 'السجل، الحدث 1113', series: null, note: '', show: true },
];

/* the one figure the reading card on board 1 gives with a topic, and with the whole decade; a topic with no figure of its own has no line */
export const LINE = { all: 'pop', c: 'res-25', d: 'pwd', s: 'ss-22', n: 'npo-26-11', b: 'b-2023' };

/* the ten governorates, by the keys of PL in copy.js: population (census 2022) and civil associations by the council's count,
   September 2024 (N2174118) and November 2026 (N2732502) */
export const GOV = {
  ba: { name: 'الباحة (مقر الإمارة)', band: 'السراة', pop: 90515, n24: 34, n26: 48 },
  bj: { name: 'بلجرشي', band: 'السراة', pop: 51787, n24: 18, n26: 19 },
  mk: { name: 'المخواة', band: 'تهامة', pop: 48333, n24: 16, n26: 17 },
  aq: { name: 'العقيق', band: 'شرق السراة', pop: 37608, n24: 12, n26: 22 },
  ql: { name: 'قلوة', band: 'تهامة', pop: 31197, n24: 12, n26: 14 },
  md: { name: 'المندق', band: 'السراة', pop: 20010, n24: 20, n26: 25 },
  qu: { name: 'القرى', band: 'السراة', pop: 19586, n24: 15, n26: 17 },
  bh: { name: 'بني حسن', band: 'السراة', pop: 15496, n24: 8, n26: 12 },
  gz: { name: 'غامد الزناد', band: 'تهامة', pop: 12506, n24: 7, n26: 9 },
  hj: { name: 'الحجرة', band: 'تهامة', pop: 12136, n24: 7, n26: 16 },
};
export const GOV_SOURCE = { pop: GASTAT + '، تعداد 2022', npo: COUNCIL };
