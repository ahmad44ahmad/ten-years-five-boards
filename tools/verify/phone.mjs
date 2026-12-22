// The phone view (scrolling column, see src/styles/phone.css), which v1 cannot be compared with picture for picture.
// Layout: nothing wider than the screen, nothing scrolls sideways, the five tabs in view, no two chart labels on top of
// each other, no text under 12px, targets a finger can hit. Content: the same figures as v1. Behaviour, by touch: the
// numbers filter, a month filters, the years slide, the events open as a sheet that Back closes, playback runs.
//   node tools/verify/phone.mjs [--new FILE|URL] [--engines chromium,webkit] [--shots DIR]
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as pw from 'playwright';
import { ROOT } from '../build.mjs';
import { ARGS, baseline } from './compare.mjs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const file = opt('new', join(ROOT, 'dist', 'index.html')), URL_ = /^https?:/.test(file) ? file : pathToFileURL(resolve(file)).href;
const ENGINES = opt('engines', process.env.PHONE_ENGINES || 'chromium').split(','), SHOTS = opt('shots', '');
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
/* iPhone Pro Max, a common iPhone, a small Android, a phone on its side: the visible page, without the browser's bars */
const SIZES = [[440, 780], [390, 664], [360, 600], [932, 380]];
let bad = 0, good = 0;
const check = (ok, what, detail = '') => { if (ok) good++; else { bad++; console.log(`FAIL  ${what}${detail ? ': ' + detail : ''}`); } };

const phone = async (browser, [w, h], motion = 'reduce') => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: motion, locale: 'ar-SA', timezoneId: 'Asia/Riyadh' });
  ctx.setDefaultTimeout(10000);
  const log = []; ctx.on('page', p => { p.on('pageerror', e => log.push(e.message)); p.on('console', m => m.type() === 'error' && log.push(m.text())); });
  const origin = /^https?:/.test(URL_) ? new URL(URL_).origin : 'file:';
  await ctx.route('**/*', r => { const u = r.request().url(); if (/^(file|data):/.test(u) || u.startsWith(origin)) return r.continue(); log.push('outside request ' + u); return r.abort(); });
  const at = async (n, url = URL_) => { const p = await ctx.newPage(); await p.goto(url + '#' + n); await p.waitForFunction(() => document.querySelector('.kpi')?.childElementCount > 0); await calm(p); return p; };
  return { ctx, at, log };
};
const calm = p => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));

/* every figure and sentence a board shows, by the element that holds it: read the same way from v1 and from the build */
const FIGURES = () => {
  const t = q => [...document.querySelectorAll(`#b${document.body.dataset.b} ${q}`)].map(n => n.textContent.trim()).filter(Boolean), top = q => [...document.querySelectorAll(q)].map(n => n.textContent.trim());
  return { h1: top('h1'), lead: top('.head p'), foot: top('.foot'), kpi: top('.kpi b'), kpiNames: top('.kpi span'), h2: t('h2'), notes: t('p.note'), cells: t('.hm .c'), totals: t('.hm .tt'), years: t('.hm .yb'), lead2: t('#dleg li'), says: t('#ins li'), rate: t('#rate button'), places: t('.pm .c.f'), names: t('.pm .lb'), dots: [t('#wf i').length], programmes: t('.ln .nm'), lanes: t('.ln .tk b'), matrix: t('#co>div:not(.note)'), year: t('#yc dd'), plans: t('#st li,#st .us b') };
};
const LAYOUT = () => {
  const W = document.documentElement.clientWidth, seen = n => { const r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(n).visibility !== 'hidden'; }, name = n => (n.getAttribute('aria-label') || n.textContent || n.className?.baseVal || n.className).trim().slice(0, 30);
  const all = [...document.body.querySelectorAll('*')].filter(n => !n.closest('.logo,dialog,script') && seen(n));
  const labels = [...document.querySelectorAll('.board svg')].filter(seen).map(s => [...s.querySelectorAll('text')].filter(seen).map(n => [name(n), n.getBoundingClientRect()]));
  const hits = []; for (const g of labels) g.forEach(([a, r], i) => g.slice(i + 1).forEach(([b, q]) => { const x = Math.min(r.right, q.right) - Math.max(r.left, q.left), y = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top); /* a line box is taller than its letters */ if (x > 2 && y > .34 * Math.min(r.height, q.height)) hits.push(`«${a}» on «${b}»`); }));
  const words = all.filter(n => [...n.childNodes].some(c => c.nodeType === 3 && c.data.trim()) && parseFloat(getComputedStyle(n).fontSize));
  return {
    page: document.documentElement.scrollWidth - W,
    sideways: all.filter(n => /auto|scroll/.test(getComputedStyle(n).overflowX) && n.scrollWidth > n.clientWidth + 1).map(name),
    out: all.filter(n => (n.tagName === 'text' || !n.namespaceURI.endsWith('svg')) && !n.closest('.dock .now')).filter(n => { const r = n.getBoundingClientRect(); return r.left < -1 || r.right > W + 1; }).map(name),
    clipped: words.filter(n => !n.namespaceURI.endsWith('svg') && n.scrollWidth > n.clientWidth + 6 && getComputedStyle(n).display !== 'inline' && !n.closest('.dock .now')).map(name),
    tabs: [...document.querySelectorAll('nav button')].filter(n => { const r = n.getBoundingClientRect(); return r.left >= 0 && r.right <= W; }).length,
    hits, small: words.filter(n => parseFloat(getComputedStyle(n).fontSize) < 12).map(name),
    // board 3's narrow year cells have the place's own button and the years in the dock as larger ways to the same events
    thumbs: [...document.querySelectorAll('button,select')].filter(seen).filter(n => { const r = n.getBoundingClientRect(); return r.height < 24 || r.width < (n.matches('.pm .c') ? 15 : 24); }).map(n => name(n) + ' ' + Math.round(n.getBoundingClientRect().width) + 'x' + Math.round(n.getBoundingClientRect().height)),
  };
};

async function layout(browser, tag, size) {
  const { ctx, at, log } = await phone(browser, size);
  await Promise.all([1, 2, 3, 4, 5].map(async n => {
    const p = await at(n), l = await p.evaluate(LAYOUT), who = `${tag} ${size.join('x')} board ${n}`;
    check(l.page <= 0, `${who}: the page is no wider than the screen`, l.page + 'px over');
    check(!l.sideways.length, `${who}: nothing scrolls sideways`, l.sideways.join(' | '));
    check(!l.out.length, `${who}: nothing is cut off at the screen's edge`, l.out.join(' | '));
    check(!l.clipped.length, `${who}: no text is wider than its box`, l.clipped.join(' | '));
    check(l.tabs === 5, `${who}: all five tabs are in view`, l.tabs + ' are');
    check(!l.hits.length, `${who}: no chart label sits on another`, l.hits.join(' | '));
    check(!l.small.length, `${who}: no text under 12px`, l.small.join(' | '));
    check(!l.thumbs.length, `${who}: every button is at least 24px`, l.thumbs.join(' | '));
    if (SHOTS) await p.screenshot({ path: join(SHOTS, `${tag}-${size[0]}-${n}.png`) });
  }));
  check(!log.length, `${tag} ${size.join('x')}: no console errors or outside requests`, log.join(' | '));
  await ctx.close();
}

async function content(browser, tag) {
  const { ctx, at } = await phone(browser, [390, 664]), v1 = pathToFileURL(baseline()).href;
  await Promise.all([1, 2, 3, 4, 5].map(async n => {
    const [a, b] = await Promise.all([at(n, v1), at(n)]), [x, y] = [await a.evaluate(FIGURES), await b.evaluate(FIGURES)];
    if (n === 4) x.matrix = x.matrix.filter(t => t !== 'البداية');
    for (const k in x) check(JSON.stringify(x[k]) === JSON.stringify(y[k]), `${tag} board ${n}: «${k}» reads as in v1`, `${JSON.stringify(x[k]).slice(0, 160)} vs ${JSON.stringify(y[k]).slice(0, 160)}`);
  }));
  await ctx.close();
}

async function touch(browser, tag) {
  const { ctx, at, log } = await phone(browser, [390, 664]), ok = (c, w, d) => check(c, `${tag} touch: ${w}`, d);
  const kpi = p => p.locator('.kpi b').allTextContents().then(a => a.join()), dlg = p => p.evaluate(() => document.querySelector('#dlg').open ? document.querySelectorAll('#dl li').length : 0);
  const now = p => p.locator('.dock .now').innerText().then(s => s.replace(/\s+/g, ' ')), tip = p => p.evaluate(() => { const t = document.querySelector('#tip'); return t.style.display === 'block' ? t.textContent : ''; });
  await Promise.all([
    (async () => {
      const p = await at(1);
      ok(await kpi(p) === '242,54,64,47', 'board 1 opens with the reference figures', await kpi(p));
      ok(await p.locator('.dock .sel').isHidden(), 'nothing is announced as selected at first');
      await p.locator('.kpi button').nth(1).tap(); ok((await kpi(p)).startsWith('54,54,'), 'a number filters to its events', await kpi(p));
      await p.locator('.kpi button').nth(1).tap(); ok(await kpi(p) === '242,54,64,47', 'the same number again shows all', await kpi(p));
      // December: a tap in the middle of its rings, where a finger lands
      const c = await p.locator('#clock').boundingBox(), P = c.width / 2; await p.locator('#clock').scrollIntoViewIfNeeded(); const q = await p.locator('#clock').boundingBox();
      await p.touchscreen.tap(q.x + P - .45 * P * Math.sin(Math.PI / 12), q.y + P - .45 * P * Math.cos(Math.PI / 12));
      ok((await kpi(p)).startsWith('50,') && /ديسمبر/.test(await now(p)), 'a tap on a month of the clock selects it, and the dock says so', await kpi(p) + ' ' + await now(p));
      await p.locator('.dock .now').tap(); ok(await dlg(p) === 50, 'the dock opens the 50 events of December', await dlg(p));
      await p.goBack(); await p.waitForTimeout(200); ok(await dlg(p) === 0 && /#1$/.test(p.url()), 'Back closes the sheet and stays on the board', p.url());
      await p.locator('.dock .now').tap(); await p.locator('#dx').tap(); await p.waitForTimeout(200); ok(await dlg(p) === 0 && (await kpi(p)).startsWith('50,'), 'the button closes it too, the selection kept');
      await p.locator('#clear').tap(); ok(await kpi(p) === '242,54,64,47', '«clear» brings back the decade', await kpi(p));
      await p.locator('.next').tap(); ok(/#2$/.test(p.url()) && await p.evaluate(() => document.querySelector('h1').getBoundingClientRect().top < innerHeight / 3 && document.querySelector('h1').getBoundingClientRect().top > 0), 'the last button leads to board 2, at its headline', p.url());
      await p.close();
    })(),
    (async () => {
      // the years, by a finger drawn along them
      const p = await at(1), year = y => p.locator(`.yrs button[data-v="${y}"]`);
      const slide = async (a, b) => { const [r, q] = [await year(a).boundingBox(), await year(b).boundingBox()], X = t => r.x + r.width / 2 + (q.x + q.width / 2 - r.x - r.width / 2) * t, Y = r.y + r.height / 2;
        await p.evaluate(([xs, y, type]) => { const fire = (n, t, x) => n.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: x, clientY: y, pointerType: type, pointerId: 7, isPrimary: true, button: t === 'pointermove' ? -1 : 0 })); const n = document.elementFromPoint(xs[0], y); fire(n, 'pointerdown', xs[0]); xs.slice(1).forEach(x => fire(n, 'pointermove', x)); fire(n, 'pointerup', xs.at(-1)); }, [[0, .25, .5, .75, 1].map(X), Y, 'touch']); };
      const on = () => p.evaluate(() => document.querySelector('.yrs').classList.contains('all') ? 'all' : [...document.querySelectorAll('.yrs [aria-pressed=true]')].map(n => n.dataset.v).join());
      await slide(2019, 2022); ok(await on() === '2019,2020,2021,2022', 'sliding along the years picks 2019 to 2022', await on());
      ok(/^91 /.test(await now(p)), 'and counts their events (24 + 25 + 16 + 26)', await now(p));
      await slide(2022, 2024); ok(await on() === '2019,2020,2021,2022,2023,2024', 'from the end of the period, sliding moves that end', await on());
      await slide(2019, 2023); ok(await on() === '2023,2024', 'and so from its start', await on());
      // the same with the browser's own touch input (Chromium only), which obeys touch-action and may turn into a scroll;
      // three times over, each step on its own, and a failure prints what the page received
      if (tag === 'chromium') {
        const cdp = await ctx.newCDPSession(p), send = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), log = () => p.evaluate(() => __got.splice(0).join(' '));
        await p.evaluate(() => { window.__got = []; for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'touchstart', 'touchend', 'touchcancel', 'click', 'scroll', 'resize']) addEventListener(t, e => { const n = e.target, w = t + (n.id ? '#' + n.id : n.dataset?.v ? '=' + n.dataset.v : ''); if (__got.at(-1) !== w) __got.push(w); }, true); });
        await p.locator('#clear').tap(); await p.waitForTimeout(350);
        for (let k = 1; k < 4; k++) {
          const a = await year(2018).boundingBox(), b = await year(2021).boundingBox(), y = a.y + a.height / 2, X = t => a.x + a.width / 2 + (b.x - a.x) * t; await log();
          await send('touchStart', X(0), y); for (const t of [.2, .4, .6, .8, 1]) await send('touchMove', X(t), y); await send('touchEnd'); await calm(p);
          ok(await on() === '2018,2019,2020,2021', `a real finger drawn along the years picks 2018 to 2021 (${k})`, await on() + ' :: ' + await log());
          await p.locator('#clear').tap(); await p.waitForTimeout(350); ok(await on() === 'all', `a tap on «clear» right after it brings back the decade (${k})`, await on() + ' :: ' + await log());
          // and one drawn up the page from the years scrolls it, choosing nothing. The finger rests before it is lifted: after a
          // flick the page glides on, and the browser itself spends the next tap on stopping it
          await p.evaluate(() => scrollTo(0, 200)); await calm(p); const c = await year(2019).boundingBox(), from = await p.evaluate(() => scrollY); await log();
          await send('touchStart', c.x + 9, c.y + 20); for (let i = 1; i < 9; i++) await send('touchMove', c.x + 9, c.y + 20 - 30 * i); await p.waitForTimeout(150); await send('touchEnd'); await p.waitForTimeout(300);
          ok(await on() === 'all' && await p.evaluate(() => scrollY) > from + 80, `a finger drawn up from the years scrolls the page and picks nothing (${k})`, await on() + ' ' + await p.evaluate(() => scrollY) + ' :: ' + await log());
        }
      }
      await p.evaluate(() => document.querySelector('#clear').hidden || document.querySelector('#clear').click()); await year(2020).tap(); ok(await on() === '2020', 'a tap picks one year', await on());
      await year(2023).tap(); ok(await on() === '2020,2021,2022,2023', 'a second year makes a period', await on());
      await p.close();
    })(),
    (async () => {
      const p = await at(2); await p.locator('#flow g[role=button]', { hasText: 'مركز التأهيل' }).last().tap(); ok(await dlg(p) === 47, 'board 2: a topic\'s label opens its 47 events', await dlg(p));
      await p.close(); const m = await at(3); await m.locator('#map g[role=button]', { hasText: 'المخواة' }).tap(); ok(await dlg(m) === 9, 'board 3: a place opens its 9 events', await dlg(m)); await m.close();
    })(),
    (async () => {
      const p = await at(4); await p.locator('#co>div:not(.note)', { hasText: '8' }).first().tap(); ok(/فوج 2019/.test(await tip(p)), 'board 4: a tap on a matrix cell explains it, and the text stays', await tip(p));
      await p.locator('#surv rect[fill="transparent"]').nth(7).tap(); ok(/7 من 13/.test(await tip(p)), 'board 4: a tap on the curve explains its point', await tip(p));
      await p.close(); const e = await at(5); await e.locator('#lens rect[fill="transparent"]').nth(3).tap(); ok(await e.locator('#yc .yy').textContent() === '2019', 'board 5: a tap on a year opens its card'); ok(!(await tip(e)), 'and leaves no tooltip behind', await tip(e)); await e.close();
    })(),
  ]);
  ok(!log.length, 'no console errors', log.join(' | '));
  await ctx.close();
}

for (const e of ENGINES) {
  const browser = await pw[e].launch(e === 'chromium' ? { channel: process.env.PW_CHANNEL || 'chromium', args: ARGS } : {});
  await Promise.all([...SIZES.map(s => layout(browser, e, s)), content(browser, e), touch(browser, e)]);
  await browser.close();
}
console.log(`\n${bad ? 'FAIL' : 'PASS'}: the phone view in ${ENGINES.join(' and ')}, ${good} checks passed, ${bad} failed.`);
process.exit(bad ? 1 : 0);
