// The years on board 1 (playing them, choosing a period, the opening), on the laptop stage and on a phone: all added
// after v1. Also the two things compare.mjs leaves out: board 1's filter bar and the navy bar's run to the window's edges.
//   node tools/verify/play.mjs [--new FILE|URL] [--engines chromium,webkit]
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as pw from 'playwright';
import { ROOT } from '../build.mjs';
import { ARGS } from './compare.mjs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const file = opt('new', join(ROOT, 'dist', 'index.html')), URL_ = /^https?:/.test(file) ? file : pathToFileURL(resolve(file)).href;
let bad = 0, good = 0;
const check = (ok, what, detail = '') => { if (ok) good++; else { bad++; console.log(`FAIL  ${what}${detail !== '' ? ': ' + detail : ''}`); } };
const LAPTOP = { viewport: { width: 1536, height: 740 } }, PHONE = { viewport: { width: 440, height: 780 }, isMobile: true, hasTouch: true };
const kpi = p => p.locator('.kpi b').allTextContents().then(a => a.join()), corner = p => p.evaluate(() => [...document.querySelectorAll('#clock text')].map(n => n.textContent).find(t => t.startsWith('حتى')) || '');
const years = p => p.evaluate(() => document.querySelector('.yrs').classList.contains('all') ? 'all' : [...document.querySelectorAll('.yrs [aria-pressed=true]')].map(n => n.dataset.v).join());
/* events in each year: 8, 11, 12, 24, 25, 16, 26, 27, 26, 33, 34 */
const UPTO = { 2016: 8, 2017: 19, 2018: 31, 2019: 55, 2020: 80, 2026: 242 };

for (const e of opt('engines', process.env.PHONE_ENGINES || 'chromium').split(',')) {
  const browser = await pw[e].launch(e === 'chromium' ? { channel: process.env.PW_CHANNEL || 'chromium', args: ARGS } : {});
  const open = async (o, motion, fake) => {
    const ctx = await browser.newContext({ ...o, reducedMotion: motion }), p = await ctx.newPage(), log = []; ctx.setDefaultTimeout(25000); // Safari's engine on a slow machine may draw nothing for its first seconds
    p.on('pageerror', x => log.push(x.message)); p.on('console', m => m.type() === 'error' && log.push(m.text()));
    // the page writes down each year the clock names, and when: a busy machine cannot make the test miss one
    await p.addInitScript(() => { window.__named = []; new MutationObserver(() => { const y = [...document.querySelectorAll('#clock text')].map(n => n.textContent).find(t => t.startsWith('حتى')); if (y && y !== __named.at(-1)?.y) __named.push({ y, t: performance.now() }); }).observe(document, { childList: true, subtree: true }); });
    if (fake) await p.clock.install({ time: new Date('2026-12-01T09:00:00+03:00') });
    await p.goto(URL_ + '#1'); await p.waitForFunction(() => document.querySelector('.kpi')?.childElementCount > 0);
    if (fake) await p.clock.pauseAt(new Date('2026-12-01T09:10:00+03:00'));
    return { p, log, done: () => ctx.close() };
  };
  await Promise.all([['laptop', LAPTOP], ['phone', PHONE]].flatMap(([name, o]) => {
    // on a phone the opening waits until the clock is scrolled into view (phone.mjs looks at the waiting itself)
    const toChart = p => o.hasTouch ? p.locator('#clock').evaluate(n => n.scrollIntoView({ block: 'center' })) : null;
    const who = `${e} ${name}: `, press = (p, q) => o.hasTouch ? p.locator(q).tap() : p.locator(q).click();
    return [
      (async () => {
        const { p, log, done } = await open(o, 'reduce', true), step = n => p.clock.runFor(1100 * n + 20);
        check(await kpi(p) === '242,54,64,47' && !(await corner(p)), who + 'with reduced motion the page opens on the whole decade, still', await kpi(p));
        await press(p, '#play'); check((await kpi(p)).startsWith(UPTO[2016] + ','), who + 'play starts at 2016', await kpi(p));
        await step(3); check((await kpi(p)).startsWith(UPTO[2019] + ',') && await corner(p) === 'حتى 2019' && await years(p) === '2016,2017,2018,2019', who + 'each second adds a year, named on the clock', [await kpi(p), await corner(p), await years(p)].join(' '));
        if (name === 'laptop') check(await p.locator('#clear').isHidden() && !(await p.locator('.head p').innerText()).includes('لاختيارك'), who + 'while they play, nothing says the reader selected something');
        const rings = await p.evaluate(() => [...document.querySelectorAll('#clock .ring')].length); check(rings === 12, who + 'the new year is a ring of twelve months', rings);
        await press(p, '#play'); await step(5); check((await kpi(p)).startsWith(UPTO[2019] + ','), who + 'the same button holds it', await kpi(p));
        await press(p, '#play'); check((await kpi(p)).startsWith(UPTO[2020] + ','), who + 'and goes on from there', await kpi(p));
        await step(8); check(await kpi(p) === '242,54,64,47' && await years(p) === 'all' && !(await corner(p)), who + 'it ends on the whole decade', await kpi(p));
        // the board is left while its years play: the next one has the whole decade. What the reader held stays, and the board's own tab holds too
        const tab = async n => { await press(p, `nav button:nth-child(${n})`); await p.clock.runFor(50); }; await press(p, '#play'); await step(3); await tab(2); await step(3);
        check(await kpi(p) === '242,54,64,47' && await years(p) === 'all' && await p.locator('#play').textContent() === 'تشغيل السنوات', who + 'left while it plays, the next board has the whole decade', await kpi(p) + ' ' + await years(p));
        await tab(1); await press(p, '#play'); await step(3); await tab(1); await step(3); check((await kpi(p)).startsWith(UPTO[2019] + ','), who + 'the board\'s own tab holds the years', await kpi(p));
        await tab(3); await step(3); check((await kpi(p)).startsWith(UPTO[2019] + ',') && await years(p) === '2016,2017,2018,2019', who + 'and a period that was held goes with the reader', await kpi(p) + ' ' + await years(p));
        await tab(1); await press(p, '#play'); check((await kpi(p)).startsWith(UPTO[2020] + ','), who + 'and goes on from there', await kpi(p)); await tab(2); await tab(1); await press(p, '#play'); check((await kpi(p)).startsWith(UPTO[2016] + ','), who + 'given back, the years start again at 2016', await kpi(p));
        check(!log.length, who + 'no console errors', log.join(' | ')); await done();
      })(),
      (async () => {
        const { p, log, done } = await open(o, 'no-preference'); await toChart(p); await p.waitForFunction(() => __named.length && ![...document.querySelectorAll('#clock text')].some(n => n.textContent.startsWith('حتى')));
        const seen = await p.evaluate(() => __named), took = seen.at(-1).t - seen[0].t;
        check(seen.map(x => x.y.slice(-4)).join() === '2016,2017,2018,2019,2020,2021,2022,2023,2024,2025' && took > 2500 && took < 6500 && await kpi(p) === '242,54,64,47', who + 'the first visit draws the decade in once, every year in turn', `${seen.map(x => x.y.slice(-4))}, ${Math.round(took)} ms, ${await kpi(p)}`);
        await p.reload(); await p.waitForFunction(() => document.querySelector('.kpi')?.childElementCount > 0); await toChart(p); await p.waitForTimeout(900); check(!(await p.evaluate(() => __named.length)) && await kpi(p) === '242,54,64,47', who + 'and not again in the same visit', await kpi(p));
        check(!log.length, who + 'no console errors in the opening', log.join(' | ')); await done();
      })(),
      (async () => {
        const { p, done } = await open(o, 'no-preference'); await toChart(p); check(await p.waitForFunction(() => document.querySelector('#play').textContent === 'إيقاف').then(() => true, () => false), who + 'the opening is playing');
        await press(p, o.hasTouch ? '.kpi button:nth-child(2)' : '.kind button[data-v="m"]'); await p.waitForTimeout(700);
        check((await kpi(p)).startsWith('54,54,') && await years(p) === 'all', who + 'a tap during the opening ends it, and does what it was meant to', await kpi(p) + ' ' + await years(p)); await done();
      })(),
      (async () => {
        // the fonts may be ready at the very moment the stage's size is first reported; a draw there is a console error in Safari's engine
        const ctx = await browser.newContext({ ...o, reducedMotion: 'reduce' }), p = await ctx.newPage(), log = []; p.on('pageerror', x => log.push(x.message)); p.on('console', m => m.type() === 'error' && log.push(m.text()));
        await p.addInitScript(() => { let go; const ready = new Promise(r => go = r), R = window.ResizeObserver; Object.defineProperty(document.fonts, 'ready', { get: () => ready });
          window.ResizeObserver = class extends R { constructor(cb) { super((es, ob) => { cb(es, ob); go(); }); } }; setTimeout(() => go(), 300); });
        await p.goto(URL_ + '#1'); await p.waitForTimeout(900); check(!log.length && await kpi(p) === '242,54,64,47', who + 'the first draw and the size watcher never meet in one frame', log.join(' | ')); await ctx.close();
      })(),
      ...(name === 'phone' ? [] : [(async () => {
        const { p, done } = await open(o, 'reduce'), mid = async y => { const r = await p.locator(`.yrs button[data-v="${y}"]`).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
        await p.mouse.move(...await mid(2018)); await p.mouse.down(); await p.mouse.move(...await mid(2020)); await p.mouse.move(...await mid(2023)); await p.mouse.up();
        check(await years(p) === '2018,2019,2020,2021,2022,2023', who + 'the mouse drawn along the years picks a period', await years(p));
        const row = await p.evaluate(() => { const a = [...document.querySelectorAll('.ctl > *')].filter(n => n.offsetWidth).map(n => n.getBoundingClientRect()), box = document.querySelector('.ctl').getBoundingClientRect(); return { n: a.length, one: Math.max(...a.map(r => r.top)) < Math.min(...a.map(r => r.bottom)), inside: a.every(r => r.left >= box.left && r.right <= box.right) }; });
        check(row.n === 7 && row.one && row.inside, who + 'the filter bar with everything in it is one row', JSON.stringify(row));
        for (const [w, h] of [[1536, 740], [1920, 900]]) { await p.setViewportSize({ width: w, height: h }); await p.locator('nav button').nth(1).click(); await p.waitForTimeout(150);
          const edge = await p.evaluate(() => { const r = document.querySelector('.top').getBoundingClientRect(), at = (x, y) => document.elementFromPoint(x, y); return { left: r.left, top: r.top, h: r.height, scroll: document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight }; });
          const { PNG } = await import('pngjs'), s = PNG.sync.read(await p.screenshot()), px = (x, y) => [...s.data.subarray((y * s.width + x) * 4, (y * s.width + x) * 4 + 3)].join();
          /* no hairline where the stage ends: rounding may move a colour by a level, a visible seam moves it by more than two */
          const y = Math.round(edge.top + edge.h / 2), seam = Array.from({ length: 9 }, (_, i) => px(Math.round(edge.left) - 4 + i, y)).every(c => c.split(',').every((v, k) => Math.abs(v - [15, 49, 68][k]) <= 2)), below = Math.round(edge.top + edge.h + 12);
          check(px(2, y) === '15,49,68' && px(w - 3, y) === '15,49,68' && px(2, below) === '255,255,255' && seam && !edge.scroll, `${who}the navy bar reaches the edges of a ${w}x${h} window, and only it`, [px(2, y), px(w - 3, y), 'seam ' + Array.from({ length: 9 }, (_, i) => px(Math.round(edge.left) - 4 + i, y)).join(' '), px(2, below), edge.scroll].join(' / ')); }
        await done();
      })()]),
    ];
  }));
  await browser.close();
}
console.log(`\n${bad ? 'FAIL' : 'PASS'}: the years on board 1, ${good} checks passed, ${bad} failed.`);
process.exit(bad ? 1 : 0);
