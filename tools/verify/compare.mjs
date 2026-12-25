// Differential check: the same scripted states on two builds (by default v1-single-file and dist/index.html),
// compared pixel for pixel and DOM for DOM, with console errors and outside requests counted.
//
//   node tools/verify/compare.mjs [--base FILE|URL] [--new FILE|URL] [--only TEXT] [--allow-attrs a,b]
//                                 [--channel chromium|chrome] [--out DIR] [--self-test]
//
// --allow-attrs names attributes the new build may ADD to an element; any other DOM difference fails.
// --self-test proves the harness: base against itself must pass, and two mutants (one colour, one number) must fail.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import { ROOT } from '../build.mjs';
import { drift, load } from './figures.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const flag = k => args.includes('--' + k);
const OUT = resolve(opt('out', join(ROOT, '.verify', 'out')));
const ALLOW = new Set((opt('allow-attrs', '') || '').split(',').filter(Boolean));
const ONLY = opt('only', '');
/* 'chromium' is Playwright's full Chromium in the new headless mode. Its default headless shell is not
   deterministic: v1 against itself differs by up to 330 px in 3 of 37 scenarios there, 0 here. */
const CHANNEL = opt('channel', process.env.PW_CHANNEL || 'chromium');
/* Pixels: a pixel differs when one of its channels moves by more than TOL levels of 255. On Windows the renderer is
   exact (0 differ at any tolerance); on GitHub's Linux runners Chromium rasterises the same page with up to 6 levels of
   noise in anti-aliased edges, run to run. Text, shape and layout changes move pixels by far more than 8. Colours are
   compared exactly by another route: every element's computed colours below (a one-level colour change is caught). */
const TOL = +opt('tolerance', process.env.VERIFY_TOLERANCE ?? 8);
/* Measured on GitHub's Linux runners: without these three flags, curve edges identical in both files (an arc of the
   clock, a blade of the logo) differed by up to 46 levels on one pixel from run to run; with them those differences did
   not recur. Which of the three does it was not isolated. Exported for the other checks, so every page is drawn alike. */
export const ARGS = ['--disable-gpu', '--disable-partial-raster', '--disable-skia-runtime-opts'];

/* Corrections of fact made to the content after v1. They are applied to the copy of v1 that the build is compared with,
   so everything else is still compared exactly, and a build without them fails. Each must find its place exactly once.
   2026-12-22: the approved list of the sector's events replaces the first one (242 events for 206; the rule of choice was
   reviewed, 19 left and 55 came in). The events are too many to write out here, so they come from src/data; what is
   written out, by hand, is TALLY (figures.mjs), which they must meet, so that a slip in the data still shows. The sentences the new
   list made untrue follow, each beside its new wording. December 2026 now holds an event, so v1 no longer draws it as
   lying after the register's last day. */
const PROSE = [
  ['ظهرت 6 منها مجدداً', 'ظهرت 5 منها مجدداً'],
  // v1 typed these two board 4 KPIs by hand; the build computes them
  ["[14, 'ظهرت في 2025 أو 2026'], [7, 'لم تظهر بعد 2024']", "[13, 'ظهرت في 2025 أو 2026'], [8, 'لم تظهر بعد 2024']"],
  // and this one, the decade's average share of turning points
  ['pc(42, 206)', 'pc(54, 242)'],
  ['إلى نحو 22 بعدها', 'إلى نحو 26 بعدها'],
  ['وبني حسن وغامد الزناد بلا حدث باسميهما', 'وغامد الزناد أقلها: حدث واحد باسمها'],
  ["ltr('6/12/2026') + ' م: 206 أحداث في", "ltr('22/12/2026') + ' م: 242 حدثاً في"],
  ["ltr('29/11/2026')", "ltr('9/12/2026')"],
  ['const FT = [SRC + ED + LD, ', "const FT = [SRC + ' وزادت على النسخة السابقة (206) بمراجعة قاعدة الاختيار، لا بنمو العمل.' + ED + LD, "],
  ['و98 حدثاً مصدرها', 'و143 حدثاً مصدرها'],
  [' ورد اسم غامد الزناد مرة واحدة خارج تصنيف القطاع.', ' وزادت على النسخة السابقة (206) بمراجعة قاعدة الاختيار، لا بنمو العمل.'],
  ['متتبعة بجميع القطاعات.', 'متتبعة في أحداث القطاع.'],
  ['الوزارة تتصدر 12 حدثاً فقط، لكن 7 منها', 'الوزارة تتصدر 11 حدثاً فقط، لكن 8 منها'],
  ['حين تلتقي الإمارة بالوزارة يصير أكثر من نصف الأحداث نقاطاً فارقة', 'النقاط الفارقة <span dir="ltr">36%</span> من لقاءات الإمارة بالوزارة، و<span dir="ltr">17%</span> من بقية الأحداث'],
  ['إلا محطتين: المندق والحجرة.', 'إلا 4 منها: المندق والعقيق وقلوة والحجرة.'],
  ['ديسمبر 2026 خارج مدة السجل.', 'ديسمبر 2026 غير مكتمل.'],
  ['gone = m === 11 && y === 2026', 'gone = false'],
];
function corrected(html) {
  const once = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`v1 correction: «${a.slice(0, 60)}» found ${s.split(a).length - 1} times`); return s.replace(a, () => b); };
  const [, open, json] = html.match(/(<script id="data"[^>]*>)([\s\S]*?)<\/script>/), D = JSON.parse(json), N = load(), slips = drift(N);
  if (slips.length) throw new Error('the data: ' + slips.join('; '));
  if (JSON.stringify(N.xl) !== JSON.stringify(D.xl)) throw new Error('the data: board 5 is a count of its own and does not change');
  html = once(html, open + json, open + JSON.stringify(N).replace(/<\//g, '<\\/'));
  return PROSE.reduce((h, [a, b]) => once(h, a, b), html);
}

export function baseline() {
  const p = join(ROOT, '.verify', 'v1.html');
  mkdirSync(join(ROOT, '.verify'), { recursive: true });
  writeFileSync(p, corrected(execFileSync('git', ['show', 'v1-single-file:index.html'], { cwd: ROOT, maxBuffer: 1 << 26, encoding: 'utf8' })));
  return p;
}
const target = s => /^https?:/.test(s) ? s : pathToFileURL(resolve(s)).href;

/* ---------- scenarios ---------- */
const SCEN = [];
const add = (name, o, steps) => SCEN.push({ name, vp: [1366, 768], hash: '#1', ...o, steps });
/* the laptop stage and print only: the phone view was redrawn after v1 and has its own checks in phone.mjs */
const VIEWS = [[1920, 1080], [1366, 768]];
for (const [w, h] of VIEWS) for (let b = 1; b <= 5; b++) add(`board${b}@${w}x${h}`, { vp: [w, h], hash: '#' + b }, async (p, snap) => { await snap('view'); });
const click = (p, sel) => p.locator(sel).first().click();
add('b1-years', {}, async (p, snap) => { await click(p, '.yrs button[data-v="2020"]'); await snap('2020'); await click(p, '.yrs button[data-v="2023"]'); await snap('2020-2023'); await click(p, '.yrs button[data-v="2023"]'); await snap('2023'); });
add('b1-kinds', {}, async (p, snap) => { for (const v of ['m', 'x', 'c']) { await click(p, `.kind button[data-v="${v}"]`); await snap(v); } });
add('b1-topic-clear', {}, async (p, snap) => { await p.selectOption('#topic', 'c'); await snap('topic-c'); await click(p, '#clear'); await snap('cleared'); });
add('b1-month-lead', {}, async (p, snap) => { await click(p, '#clock > g:nth-of-type(12) > path[fill="transparent"]'); await snap('december'); await click(p, '#dleg li:nth-child(2) button'); await snap('december+lead'); });
add('b1-tooltip', {}, async (p, snap) => { await p.locator('#heat button.c').nth(30).hover(); await snap('heat-cell'); await p.locator('#clock > g:nth-of-type(3) > path').nth(6).hover(); await snap('clock-cell'); });
add('b1-tooltip@1920', { vp: [1920, 1080] }, async (p, snap) => { await p.locator('#heat button.c').nth(70).hover(); await snap('heat-cell'); });
add('b1-dialog', {}, async (p, snap) => {
  await click(p, '#list'); await snap('open'); await click(p, '#dx'); await snap('closed-by-button');
  await click(p, '#list'); await p.keyboard.press('Escape'); await snap('closed-by-escape');
  await click(p, '#list'); await p.mouse.click(1340, 400); await snap('closed-by-backdrop');
});
add('b1-cell-dialog', {}, async (p, snap) => { await p.locator('#clock > g:nth-of-type(12) > path').nth(8).click(); await snap('open'); await click(p, '#dx'); await snap('closed'); });
add('b2-lens', { hash: '#2' }, async (p, snap) => { await click(p, '.lens button[data-v="x"]'); await snap('x'); await click(p, '.lens button[data-v="r"]'); await snap('r'); });
add('b2-ribbon', { hash: '#2' }, async (p, snap) => { await p.locator('#flow > g > path').nth(4).hover({ force: true }); await snap('hover'); const rib = p.locator('#flow > g > path').nth(4); await rib.click({ force: true }); /* since version 3 the first click pins the ribbon and the second opens its events */ if (!await p.evaluate(() => document.querySelector('#dlg').open)) await rib.click({ force: true }); await snap('dialog'); });
add('b3-play', { hash: '#3', clock: true }, async (p, snap) => { await click(p, '#play'); await p.clock.runFor(1100 * 3 + 50); await snap('2016-2019'); await p.clock.runFor(1100 * 8); await snap('ended'); });
add('b4-age', { hash: '#4' }, async (p, snap) => { await click(p, '.age button[data-v="1"]'); await snap('by-age'); await click(p, '.age button[data-v="0"]'); await snap('by-year'); });
add('b4-survival-tip', { hash: '#4' }, async (p, snap) => { await p.locator('#surv rect[fill="transparent"]').nth(5).hover(); await snap('hover'); });
add('b5-year', { hash: '#5' }, async (p, snap) => { await click(p, '#lens > g:nth-of-type(4) > rect[fill="transparent"]'); await snap('2019'); });
add('keys', {}, async (p, snap) => { await p.keyboard.press('ArrowLeft'); await snap('next'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowRight'); await snap('back'); });
add('resize', { hash: '#3' }, async (p, snap) => { await p.setViewportSize({ width: 390, height: 844 }); await settle(p); await p.setViewportSize({ width: 1366, height: 768 }); await snap('landscape'); });
for (let b = 1; b <= 5; b++) add(`print${b}`, { hash: '#' + b, media: 'print' }, async (p, snap) => snap('print'));

/* ---------- one run of one scenario on one build ---------- */
async function settle(p, fake) {
  if (fake) { await p.clock.runFor(100); return; }
  // wait until three frames in a row leave the layout where it was (a resize redraws in a frame of its own)
  await p.evaluate(() => new Promise(done => {
    const sig = () => { const s = document.querySelector('.stage').getBoundingClientRect(); return [document.body.scrollHeight, s.width, s.height, document.querySelectorAll('svg *').length].join(); };
    let last = sig(), calm = 0;
    const tick = () => { const now = sig(); calm = now === last ? calm + 1 : 0; last = now; calm >= 3 ? done() : requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }));
}
const DOM = () => {
  const ser = n => {
    if (n.nodeType === 3) return ['copy', 'ctx'].includes(n.nextSibling?.id) ? null : n.data;
    if (n.nodeType !== 1 || n.tagName === 'SCRIPT') return null;
    // a board that is not on screen is not compared: v1 itself sometimes draws board 1 there before the first go()
    if (n.matches('section.board') && n.id !== 'b' + document.body.dataset.b) return { t: 'SECTION', a: { id: n.id }, c: [] };
    // since version 3: "copy the link" and the window of official figures, each with the space before it, board 2's pin, what sifts the window of events and the printing of the five boards are new
    if (['copy', 'ctx', 'pin', 'find', 'print'].includes(n.id)) return null;
    const o = { t: n.tagName, a: {} }, cs = getComputedStyle(n);
    for (const at of n.attributes) if (!(n.id === 'play' && (at.name === 'data-on' || (at.name === 'style' && document.body.dataset.b === '0')))) o.a[at.name] = at.value;
    // the drawn colours, opacity and type of every element, exact: what pixels compared with a tolerance cannot prove
    o.s = ['color', 'background-color', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'fill', 'stroke', 'opacity', 'fill-opacity', 'stroke-opacity', 'font-family', 'font-size', 'font-weight', 'visibility'].map(k => cs.getPropertyValue(k)).join('|');
    // since version 3: a pressed button of the filter bar has colours that can be read, and the headline numbers are buttons
    if (n.matches('.seg button[aria-pressed=true]') && !n.closest('.yrs.all')) o.s = 'pressed';
    if (n.parentElement?.matches('.kpi')) { o.t = 'DIV'; delete o.a['aria-pressed']; delete o.a['aria-atomic']; }
    if (n.closest('#flow')) delete o.a['aria-pressed'];
    if (n.tagName === 'SELECT') o.v = n.value;
    if (n.tagName === 'DIALOG') o.open = n.open;
    o.c = [...n.childNodes].map(ser).filter(x => x !== null);
    // since version 3 the events stand under a heading for each year; v1 had one list of them
    if (n.id === 'dl') { o.t = 'OL'; o.c = [...n.querySelectorAll('li')].map(ser); }
    return o;
  };
  return { html: [document.documentElement.className, document.documentElement.getAttribute('style')], hash: location.hash, body: ser(document.body), tip: ser(document.getElementById('tip')), kpi: [...document.querySelectorAll('.kpi b')].map(b => b.textContent), dlg: document.querySelectorAll('#dl li').length };
};

/* What the laptop stage gained after v1, and so is left out of the comparison. The filter bar gained the play button on
   board 1, which moves its neighbours, readable pressed buttons and "copy the link": its pixels are masked, its DOM is still
   compared but for the exceptions named in DOM above. The headline numbers are buttons, compared as they were but for the
   line under the pressed one, which is switched off here. The navy bar runs on beside the stage: that is switched off here, with the body's clipping put back, which
   draws the one column of pixels where they meet as v1 does. play.mjs checks both. The button that prints the five boards stands in that bar, between the
   logo and the tabs: it is unseen here, and keeps its room, so a tab that it moved would still show. */
const SHOT = p => ({ animations: 'disabled', caret: 'hide', mask: [p.locator('.ctl')], style: '#print{visibility:hidden!important}html.fit .kpi>::after{display:none!important}html.fit body{overflow:hidden!important}html.fit .top{border-image:none!important}' });

async function run(browser, url, sc) {
  const ctx = await browser.newContext({ viewport: { width: sc.vp[0], height: sc.vp[1] }, deviceScaleFactor: 1, reducedMotion: 'reduce', locale: 'ar-SA', timezoneId: 'Asia/Riyadh' });
  const origin = /^https?:/.test(url) ? new URL(url).origin : null;
  const outside = [], errors = [];
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file:') || u.startsWith('data:') || (origin && u.startsWith(origin))) return r.continue(); outside.push(u); return r.abort(); });
  ctx.setDefaultTimeout(15000);
  const p = await ctx.newPage();
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  p.on('pageerror', e => errors.push(String(e)));
  if (sc.clock) await p.clock.install({ time: new Date('2026-12-01T09:00:00+03:00') });
  if (sc.media) await p.emulateMedia({ media: sc.media });
  await p.goto(url + sc.hash);
  await p.waitForFunction(() => document.querySelector('.kpi')?.childElementCount > 0);
  if (sc.clock) await p.clock.pauseAt(new Date('2026-12-01T09:10:00+03:00'));
  await settle(p, sc.clock);
  const snaps = [];
  const snap = async (label, o = {}) => {
    await settle(p, sc.clock);
    let png;
    if (o.tall) {
      const vp = p.viewportSize(), H = await p.evaluate(() => Math.max(document.body.scrollHeight, document.documentElement.scrollHeight));
      await p.setViewportSize({ width: vp.width, height: Math.min(H, 12000) }); await settle(p, sc.clock);
      png = await p.screenshot(SHOT(p));
      snaps.push({ label, png, dom: await p.evaluate(DOM) });
      await p.setViewportSize(vp); await settle(p, sc.clock);
      return;
    }
    png = await p.screenshot(SHOT(p));
    snaps.push({ label, png, dom: await p.evaluate(DOM) });
  };
  await sc.steps(p, snap);
  await ctx.close();
  return { snaps, outside, errors };
}

/* ---------- comparison ---------- */
function pixels(a, b) {
  const A = PNG.sync.read(a), B = PNG.sync.read(b);
  if (A.width !== B.width || A.height !== B.height) return { n: Infinity, size: `${A.width}x${A.height} vs ${B.width}x${B.height}` };
  const D = new PNG({ width: A.width, height: A.height }); let n = 0, noise = 0;
  for (let i = 0; i < A.data.length; i += 4) {
    const d = Math.max(Math.abs(A.data[i] - B.data[i]), Math.abs(A.data[i + 1] - B.data[i + 1]), Math.abs(A.data[i + 2] - B.data[i + 2]), Math.abs(A.data[i + 3] - B.data[i + 3]));
    if (d > TOL) n++; else if (d) noise++;
    // red: differs; orange: noise within the tolerance; the rest faded
    const [r, g, b] = d > TOL ? [255, 0, 0] : d ? [255, 170, 0] : [A.data[i] * .25 + 191, A.data[i + 1] * .25 + 191, A.data[i + 2] * .25 + 191];
    D.data[i] = r; D.data[i + 1] = g; D.data[i + 2] = b; D.data[i + 3] = 255;
  }
  return { n, noise, total: A.width * A.height, diff: n ? PNG.sync.write(D) : null };
}
/* #FFF and #FFFFFF name the same colour: hex colours are compared expanded and lower-cased (pixels still catch any real change) */
const canon = v => v == null ? v : v.replace(/#([0-9a-fA-F]{3,6})\b/g, (_, h) => '#' + (h.length === 3 ? h.replace(/./g, c => c + c) : h).toLowerCase());
function dom(a, b, path = '', out = [], added = { n: 0 }) {
  if (out.length > 12) return out;
  if (typeof a === 'string' || typeof b === 'string') { if (a !== b) out.push(`${path}: text ${JSON.stringify(String(a).slice(0, 80))} vs ${JSON.stringify(String(b).slice(0, 80))}`); return out; }
  if (!a || !b) { if (a !== b) out.push(`${path}: node missing`); return out; }
  if (a.t !== b.t) { out.push(`${path}: <${a.t}> vs <${b.t}>`); return out; }
  const here = `${path}/${a.t.toLowerCase()}${a.a.id ? '#' + a.a.id : ''}`;
  for (const k of new Set([...Object.keys(a.a), ...Object.keys(b.a)])) {
    if (canon(a.a[k]) === canon(b.a[k])) continue;
    if (!(k in a.a) && ALLOW.has(k)) { added.n++; continue; }
    out.push(`${here} [${k}]: ${JSON.stringify(a.a[k]?.slice(0, 80))} vs ${JSON.stringify(b.a[k]?.slice(0, 80))}`);
  }
  if (a.v !== b.v || a.open !== b.open) out.push(`${here}: value/open ${a.v}/${a.open} vs ${b.v}/${b.open}`);
  if (a.s !== b.s) { const x = a.s.split('|'), y = b.s.split('|'), k = x.findIndex((v, i) => v !== y[i]); out.push(`${here} {style ${k}}: ${x[k]} vs ${y[k]}`); }
  if (a.c.length !== b.c.length) { out.push(`${here}: ${a.c.length} children vs ${b.c.length}`); return out; }
  a.c.forEach((x, i) => dom(x, b.c[i], `${here}[${i}]`, out, added));
  return out;
}
function compareSnap(a, b) {
  const px = pixels(a.png, b.png), added = { n: 0 }, problems = [];
  if (JSON.stringify(a.dom.html) !== JSON.stringify(b.dom.html)) problems.push(`html class/style: ${a.dom.html} vs ${b.dom.html}`);
  if (a.dom.hash !== b.dom.hash) problems.push(`hash ${a.dom.hash} vs ${b.dom.hash}`);
  if (JSON.stringify(a.dom.kpi) !== JSON.stringify(b.dom.kpi)) problems.push(`kpi ${a.dom.kpi} vs ${b.dom.kpi}`);
  if (a.dom.dlg !== b.dom.dlg) problems.push(`dialog items ${a.dom.dlg} vs ${b.dom.dlg}`);
  problems.push(...dom(a.dom.body, b.dom.body, 'body', [], added), ...dom(a.dom.tip, b.dom.tip, 'tip', [], added));
  return { px, problems, added: added.n };
}

export async function compare(baseFile, newFile, { only = ONLY, quiet = false, scenarios = SCEN } = {}) {
  const browser = await chromium.launch({ channel: CHANNEL, args: ARGS });
  const base = target(baseFile), neu = target(newFile), rows = [], ways = [];
  let pixelFails = 0;
  let failed = 0;
  mkdirSync(OUT, { recursive: true });
  const check = async sc => {
    const A = await run(browser, base, sc), B = await run(browser, neu, sc), bad = [], here = [], px = [];
    let pixelOnly = true;
    if (A.snaps.length !== B.snaps.length) { bad.push(`snapshots ${A.snaps.length} vs ${B.snaps.length}`); pixelOnly = false; }
    A.snaps.forEach((a, i) => {
      const b = B.snaps[i]; if (!b) return;
      const r = compareSnap(a, b), tag = `${sc.name}.${a.label}`;
      here.push({ tag, px: r.px.n, noise: r.px.noise || 0, added: r.added });
      if (r.px.n) { px.push(i); bad.push(`${tag}: ${r.px.n === Infinity ? r.px.size : r.px.n + ' px differ'}`); writeFileSync(join(OUT, tag + '.base.png'), a.png); writeFileSync(join(OUT, tag + '.new.png'), b.png); if (r.px.diff) writeFileSync(join(OUT, tag + '.diff.png'), r.px.diff); }
      if (r.problems.length) { bad.push(`${tag}: DOM\n      ` + r.problems.join('\n      ')); pixelOnly = false; }
    });
    const other = [];
    if (B.errors.length) other.push(`console errors in the new build: ${B.errors.join(' | ')}`);
    if (B.outside.length) other.push(`outside requests in the new build: ${B.outside.join(' ')}`);
    if (A.errors.length && !quiet) console.log(`  note: the base build logged ${A.errors.length} console error(s): ${A.errors[0]}`);
    if (sc.name === 'board1@1366x768') { const k = B.snaps[0].dom.kpi.join(','); if (k !== '242,54,64,47') other.push(`board 1 KPIs read ${k}, not 242,54,64,47`); }
    if (sc.name === 'b1-dialog' && B.snaps[0].dom.dlg !== 242) other.push(`the dialog opened with ${B.snaps[0].dom.dlg} events, not 242`);
    if (other.length) pixelOnly = false;
    return { bad: [...bad, ...other], pixelOnly, here, px, B };
  };
  for (const sc of scenarios.filter(s => !only || s.name.includes(only))) {
    const r = await check(sc);
    let loads = 0;
    // Pixels alone differ, the DOM equal. On Linux v1 itself draws some states more than one way (board 4's portrait
    // view: a card's last pixel row white in 8 of 20 loads, page grey in 12). So the new build's picture is kept and v1
    // alone is reloaded, up to 10 times: a state passes only once v1 itself has drawn that picture (within TOL).
    // A real change never appears among v1's own pictures, so it stays red.
    if (r.bad.length && r.pixelOnly) {
      const open = new Set(r.px);
      while (open.size && loads < 10) {
        const A = await run(browser, base, sc); loads++;
        for (const i of [...open]) if (A.snaps[i] && pixels(A.snaps[i].png, r.B.snaps[i].png).n === 0) open.delete(i);
      }
      if (!open.size) { ways.push(`${sc.name}: ${r.px.map(i => r.here[i].tag.split('.').pop()).join(', ')} (v1 drew the build's picture on reload ${loads})`); r.bad = []; }
      else r.bad.push(`v1 reloaded ${loads} times never drew the build's picture of ${[...open].map(i => r.here[i].tag).join(', ')}`);
    }
    rows.push(...r.here);
    if (r.bad.length) { failed++; if (r.pixelOnly) pixelFails++; }
    if (!quiet) console.log(`${r.bad.length ? 'FAIL' : 'ok  '}  ${sc.name}  (${r.here.length} states${loads ? `, v1 reloaded ${loads}` : ''})` + (r.bad.length ? '\n    ' + r.bad.join('\n    ') : ''));
  }
  await browser.close();
  if (ways.length && !quiet) console.log('\nstates v1 itself draws more than one way, the build drawing one of them:\n  ' + ways.join('\n  '));
  const added = rows.reduce((s, r) => s + r.added, 0);
  return { failed, pixelFails, ways: ways.length, states: rows.length, scenarios: new Set(rows.map(r => r.tag.split('.')[0])).size, added, noisy: rows.filter(r => r.noise).length };
}

async function selfTest(baseFile) {
  console.log('self-test 1: the base against itself must pass every scenario');
  const same = await compare(baseFile, baseFile, { quiet: true });
  console.log(`  ${same.failed === 0 ? 'ok' : 'FAIL'}: ${same.failed} of ${same.scenarios} scenarios failed, ${same.states} states`);
  const src = readFileSync(baseFile, 'utf8'), mut = [];
  const mk = (name, from, to) => { if (!src.includes(from)) throw new Error('mutant anchor missing: ' + from); const f = join(ROOT, '.verify', `mutant-${name}.html`); writeFileSync(f, src.replace(from, to)); mut.push([name, f]); };
  mk('colour', '--or:#F7941D', '--or:#F7941E');
  mk('number', '242 حدثاً في قطاع', '243 حدثاً في قطاع');
  // a change only pixels can see (the cards' corner radius is not among the computed styles compared): the pixel path
  // must fail it, through all of v1's reloads
  mk('radius', '.card{background:var(--card);border-radius:8px', '.card{background:var(--card);border-radius:9px');
  let ok = same.failed === 0;
  for (const [name, f] of mut) {
    const r = await compare(baseFile, f, { quiet: true, scenarios: SCEN.filter(s => ['board1@1366x768', 'board5@1366x768'].includes(s.name)) });
    const byPixels = name !== 'radius' || (r.failed > 0 && r.pixelFails === r.failed);
    console.log(`self-test mutant «${name}»: ${r.failed && byPixels ? 'ok, caught' : 'FAIL, not caught'} (${r.failed} of ${r.scenarios} scenarios failed, ${r.pixelFails} by pixels alone)`);
    ok &&= r.failed > 0 && byPixels;
  }
  return ok;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const baseFile = opt('base', null) || baseline();
  if (flag('self-test')) process.exit(await selfTest(baseFile) ? 0 : 1);
  const newFile = opt('new', join(ROOT, 'dist', 'index.html'));
  if (!/^https?:/.test(newFile) && !existsSync(newFile)) { console.error(`no ${newFile}: run npm run build first`); process.exit(2); }
  const r = await compare(baseFile, newFile);
  // the built file may not be larger than v1 (a URL is fetched by the scenarios, not measured here)
  let big = false;
  if (!/^https?:/.test(newFile)) { const [a, b] = [baseFile, newFile].map(f => statSync(f).size); big = b > a; console.log(`${big ? 'FAIL' : 'ok  '}  size: ${b.toLocaleString('en-US')} bytes, v1 ${a.toLocaleString('en-US')}`); }
  console.log(`\n${r.failed || big ? 'FAIL' : 'PASS'}: ${r.scenarios - r.failed} of ${r.scenarios} scenarios, ${r.states} states compared (pixels within ${TOL} levels in ${r.noisy}), ${r.ways} scenario(s) where v1 itself draws a state more than one way` + (ALLOW.size ? `, ${r.added} allowed attribute additions (${[...ALLOW].join(', ')})` : ''));
  process.exit(r.failed || big ? 1 : 0);
}
