// The phone view (scrolling column, see src/styles/phone.css), judged by rules of its own.
// Layout: nothing wider than the screen, nothing scrolls sideways, the five tabs in view, no two chart labels on top of
// each other, no text under 12px, targets a finger can hit. Content: the figures of the approved list, computed in Node from
// src/data/events.json (figures.mjs), and every sentence of src/data/copy.js and src/index.html in full. Behaviour, by touch: the
// numbers filter, a month filters, the years slide, the events open as a sheet that Back closes and a search sifts, playback runs.
// Window: a computer's narrow window has the same column, by the mouse and the keyboard, with its scrollbar and its height.
// Framing: the chart that plays comes between the tabs and the dock before its years go on, and the first visit's opening waits
// until the clock has been scrolled into view (src/scripts/core/frame.js).
//   node tools/verify/phone.mjs [--new FILE|URL] [--engines chromium,webkit] [--shots DIR] [--only layout|window|content|touch|framing [--size 390x664]]
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as pw from 'playwright';
import { PNG } from 'pngjs';
import { ROOT } from '../build.mjs';
import * as copy from '../../src/data/copy.js';
import { ARGS } from './compare.mjs';
import { CARDS, CLIPBOARD, CROSSED, FAINT, FEW, FLOWS, KIT, LISTED, LISTS, MAPS, MEAN, ORDER, READ, SAID, SEARCHES, SIFT, STANDS, WINDOW, cells, differ, expected, load, meets, misflow, mislisted, mismap, misplaced, misread, misshown, selections, topicOrder, yearCard } from './figures.mjs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const file = opt('new', join(ROOT, 'dist', 'index.html')), URL_ = /^https?:/.test(file) ? file : pathToFileURL(resolve(file)).href;
const ENGINES = opt('engines', process.env.PHONE_ENGINES || 'chromium').split(','), SHOTS = opt('shots', '');
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
/* iPhone Pro Max, a common iPhone, a small Android, a phone on its side: the visible page, without the browser's bars. Then a computer's narrow
   window, by the mouse: the widest that has the column, and a small one */
const SIZES = [[440, 780], [390, 664], [360, 600], [932, 380], [1023, 700, 'mouse'], [560, 500, 'mouse']];
let bad = 0, good = 0;
const check = (ok, what, detail = '') => { if (ok) good++; else { bad++; console.log(`FAIL  ${what}${detail ? ': ' + detail : ''}`); } };

/* n at a time, and never more than six windows in all: two parts of three windows each, or six of the framing. With more, Safari's engine stops
   drawing in some of them; and of some sixty opened at once, the last did not load within ten seconds on GitHub's small machines */
const few = (n, jobs) => { const left = [...jobs]; return Promise.all(Array.from({ length: n }, async () => { while (left.length) await left.shift()(); })); };
const launch = (e, more = {}) => pw[e].launch({ ...(e === 'chromium' ? { channel: process.env.PW_CHANNEL || 'chromium', args: ARGS } : {}), ...more });
const phone = async (browser, [w, h, mouse], motion = 'reduce') => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(mouse ? {} : { deviceScaleFactor: 2, isMobile: true, hasTouch: true }), reducedMotion: motion, locale: 'ar-SA', timezoneId: 'Asia/Riyadh' });
  ctx.setDefaultTimeout(10000);
  const log = []; ctx.on('page', p => { p.on('pageerror', e => log.push(e.message)); p.on('console', m => m.type() === 'error' && log.push(m.text())); });
  const origin = /^https?:/.test(URL_) ? new URL(URL_).origin : 'file:';
  await ctx.route('**/*', r => { const u = r.request().url(); if (/^(file|data):/.test(u) || u.startsWith(origin)) return r.continue(); log.push('outside request ' + u); return r.abort(); });
  const at = async (n, url = URL_) => { const p = await ctx.newPage(); await p.goto(url + '#' + n); await p.waitForFunction(() => document.querySelector('.kpi')?.childElementCount > 0); await calm(p); return p; };
  return { ctx, at, log };
};
const calm = p => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));

/* the sentences a board shows, by the element that holds them */
const WORDS = () => {
  const t = q => [...document.querySelectorAll(`#b${document.body.dataset.b} ${q}`)].map(n => n.textContent.trim()).filter(Boolean), top = q => [...document.querySelectorAll(q)].map(n => n.textContent.trim());
  return { h1: top('h1'), lead: top('.head p'), foot: top('.foot'), kpiNames: top('.kpi span'), h2: t('h2'), notes: t('p.note'), keys: t('.key li'), plans: t('#st li,#st .us>div') };
};
/* and what they must be, from the copy itself: this proves that the phone leaves nothing out, not that a sentence is true */
const plain = s => s.replace(/<[^>]+>/g, '').trim(), HTML = readFileSync(join(ROOT, 'src', 'index.html'), 'utf8');
const words = n => {
  const { B, FT, KPI, LENS, PLANS } = copy, part = HTML.match(new RegExp(`<section class="board" id="b${n - 1}">([\\s\\S]*?)</section>`))[1], own = re => [...part.matchAll(re)].map(m => plain(m[1])).filter(Boolean), five = n === 5;
  return { h1: [plain(n === 2 ? LENS.l.h : B[n - 1].h)], lead: [plain(B[n - 1].p)], foot: [plain(FT[n - 1])], kpiNames: (n === 4 ? KPI.cohorts : five ? KPI.emirate : KPI.events).map(k => k[0]),
    h2: [...own(/<h2[^>]*>([\s\S]*?)<\/h2>/g), ...(n === 2 ? [LENS.l.r] : []), ...(five ? [...PLANS.units, ...PLANS.figures].map(p => p[0]) : [])],
    notes: [...own(/<p class="note">([\s\S]*?)<\/p>/g), ...(five ? [...PLANS.units, ...PLANS.figures].map(p => p[1]).concat(copy.CLASSES, copy.MEET.note) : [])],
    keys: own(/<li>([\s\S]*?)<\/li>/g),
    plans: five ? [...PLANS.units.flatMap(p => p[2].map(([k, l]) => `${k} ${l}`)), ...PLANS.figures.flatMap(p => p[2].map(([k, l]) => k + l))] : [] };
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
  const { ctx, at, log } = await phone(browser, size), press = l => size[2] ? l.click() : l.tap();
  // each board as it opens, and boards 1 to 3 with a topic and a period chosen too: the dock then says so in a row of its own
  await few(3, [1, 2, 3, 4, 5, -1, -2, -3].map(k => async () => {
    const n = Math.abs(k), p = await at(n), who = `${tag} ${size.join('x')} board ${n}${k < 0 ? ' with a selection' : ''}`;
    if (k < 0) { await p.selectOption('#topic', 'n'); await press(p.locator('.yrs button[data-v="2021"]')); await press(p.locator('.yrs button[data-v="2024"]')); await calm(p); check(await p.locator('.dock .sel').isVisible(), `${who}: the dock says what is selected`); }
    const looks = async who => {
    const l = await p.evaluate(LAYOUT), faint = await p.evaluate(FAINT); check(!faint.length, `${who}: every pressed button can be read (4.5 or more)`, faint.join(' | '));
    check(l.page <= 0, `${who}: the page is no wider than the screen`, l.page + 'px over');
    check(!l.sideways.length, `${who}: nothing scrolls sideways`, l.sideways.join(' | '));
    check(!l.out.length, `${who}: nothing is cut off at the screen's edge`, l.out.join(' | '));
    check(!l.clipped.length, `${who}: no text is wider than its box`, l.clipped.join(' | '));
    check(l.tabs === 5, `${who}: all five tabs are in view`, l.tabs + ' are');
    check(!l.hits.length, `${who}: no chart label sits on another`, l.hits.join(' | '));
    check(!l.small.length, `${who}: no text under 12px`, l.small.join(' | '));
    check(!l.thumbs.length, `${who}: every button is at least 24px`, l.thumbs.join(' | '));
    };
    await looks(who); if (n === 3) await p.evaluate(KIT);
    if (n === 3) { const off = misplaced(await p.evaluate(STANDS)); check(!off.length, `${who}: every place inside its own band`, off.join(' | ')); }
    if (n === 3) { for (const [v, name] of copy.READS.slice(1)) { await press(p.locator(`#read button[data-v="${v}"]`)); await looks(`${who}, read by «${name}»`); const c = await p.evaluate(() => window.__clear()); check(!c.hits.length && !c.out.length, `${who}, read by «${name}»: every word of the map clear of the rest and inside it`, [...c.hits, ...c.out].slice(0, 3).join(' | ')); } await press(p.locator('#read button').first()); }
    if (n === 4) { const on = await p.evaluate(CROSSED); check(!on.length, `${who}: no word of the curve on its lines`, on.join(' | ')); }
    if (SHOTS) await p.screenshot({ path: join(SHOTS, `${tag}-${size[0]}-${n}${k < 0 ? '-selected' : ''}.png`) });
    await p.close();
  }));
  check(!log.length, `${tag} ${size.join('x')}: no console errors or outside requests`, log.join(' | '));
  await ctx.close();
}

async function content(browser, tag) {
  const { ctx, at } = await phone(browser, [390, 664]), want = expected(load(), copy);
  await few(3, [1, 2, 3, 4, 5].map(n => async () => {
    const p = await at(n), off = differ(await p.evaluate(READ), want[n]), is = await p.evaluate(WORDS), must = words(n);
    check(!off.length, `${tag} board ${n}: the figures of the approved list`, off.join(' | '));
    for (const k in must) { const lost = must[k].filter(s => !is[k].includes(s)); check(!lost.length, `${tag} board ${n}: «${k}» in full, as the copy has it`, lost.map(s => s.slice(0, 90)).join(' | ')); }
    await p.close();
  }));
  await ctx.close();
}

/* a computer's narrow window, by the keyboard: what has the focus is never behind the tabs, the years under them or the dock, down the board and back up; Tab along the dock's own
   buttons leaves the page where it is; and a dialog moves nothing and gives the focus back. Playwright hides Chromium's scrollbars: here they are shown */
async function keys(browser, tag, size) {
  const own = tag === 'chromium' ? await launch(tag, { ignoreDefaultArgs: ['--hide-scrollbars'] }) : browser, { ctx, at, log } = await phone(own, size), who = n => `${tag} ${size.join('x')} board ${n} by the keyboard`;
  const stop = p => p.evaluate(() => { const a = document.activeElement, r = a.getBoundingClientRect(), top = a.closest('.top,.dock,.hd'), lid = (a.closest('.hm')?.querySelector('.yl') || a.closest('.ln')?.querySelector('.hd') || document.querySelector('nav')).getBoundingClientRect().bottom, foot = document.querySelector('.dock').getClientRects()[0]?.top ?? innerHeight, seen = Math.min(r.bottom, foot) - Math.max(r.top, lid);
    return { name: (a.getAttribute('aria-label') || a.textContent).trim().slice(0, 30), body: a === document.body, dock: !!a.closest('.dock'), y: Math.round(scrollY), hidden: !top && a !== document.body && seen < Math.min(r.height, 24) - 1 }; });
  await few(3, [1, 2, 3, 4, 5].map(n => async () => {
    const p = await at(n), hidden = [], jumps = []; let last = null, seen = 0;
    for (const key of ['Tab', 'Shift+Tab']) for (let i = 0; i < 140; i++) { await p.keyboard.press(key); let s = await stop(p); if (s.hidden) { /* Safari's engine scrolls a moment later */ await p.waitForTimeout(300); s = await stop(p); } if (s.body) break; seen++; if (s.hidden) hidden.push(s.name); if (last?.dock && s.dock && s.y !== last.y) jumps.push(`${s.name} ${last.y} -> ${s.y}`); last = s; }
    check(seen > 20 && !hidden.length, `${who(n)}: ${seen} stops, none behind the tabs or the dock`, `${hidden.length} are: ${hidden.slice(0, 4).join(' | ')}`); check(!jumps.length, `${who(n)}: Tab along the dock leaves the page where it is`, jumps.slice(0, 3).join(' | ')); await p.close();
  }));
  const p = await at(1), left = () => p.evaluate(() => document.querySelector('#clock').getBoundingClientRect().left); await p.locator('#heat button.c', { hasText: '4' }).first().focus(); const was = await left(); await p.keyboard.press('Enter'); await calm(p); const open = await left(); await p.keyboard.press('Escape'); await calm(p);
  check(await p.evaluate(() => !document.querySelector('#dlg').open && document.activeElement.matches('#heat button.c')) && open === was && await left() === was, `${who(1)}: a dialog moves nothing, and its cell has the focus again`, `${was}, ${open}, ${await left()}`);
  if (own !== browser) {
    // the room kept for the scrollbar is dimmed with the page: the dialog's own backdrop does not reach it
    check(await p.evaluate(() => innerWidth - document.documentElement.clientWidth) > 5, `${who(1)}: the page has a scrollbar`);
    if (size[0] > 1000) for (const n of [1, 2, 3, 4, 5]) { await p.locator('nav button').nth(n - 1).click(); await p.evaluate(() => document.querySelector('#dlg').showModal()); await calm(p); const im = PNG.sync.read(await p.screenshot()), ink = x => [0, 1, 2].map(c => im.data[(300 * im.width + x) * 4 + c]), a = ink(im.width - 5), b = ink(im.width - 25); check(a.every((v, i) => Math.abs(v - b[i]) <= 8), `${who(n)}: under a dialog the room of the scrollbar is as dark as the page`, `${a} beside ${b}`); await p.evaluate(() => document.querySelector('#dlg').close()); await calm(p); }
  }
  check(!log.length, `${tag} ${size.join('x')} by the keyboard: no console errors`, log.join(' | ')); await ctx.close(); if (own !== browser) await own.close();
}

/* a low window of a computer, or a tablet held sideways: the chart that plays stands whole between the tabs and the dock, and one whose window is made lower
   or higher is drawn anew for its size: scaled instead, its text would be smaller than its own font says. And a board that comes up is drawn once: drawn
   again at once, the dots of the map would not be seen to come in */
async function low(browser, tag, size, windows) {
  // a slow machine draws the new size late (Safari's engine on GitHub's: more than 150 ms), so the drawing itself is waited for: one that never comes still fails
  const { ctx, at, log } = await phone(browser, size), fits = async (p, q, w, h) => { const from = Date.now(); await p.setViewportSize({ width: w, height: h }); await p.waitForFunction(([q, h]) => { const s = document.querySelector(q); return innerHeight === h && Math.abs(s.getBoundingClientRect().width - s.viewBox.baseVal.width) <= 1; }, [q, h], { polling: 50, timeout: 3000 }).catch(() => {}); return Date.now() - from; }; tag += size[2] ? ' by the mouse,' : ' by touch,';
  for (const [n, q] of [[1, '#clock'], [3, '#map']]) {
    const p = await at(n), see = () => p.evaluate(q => { const s = document.querySelector(q), r = s.getBoundingClientRect(), nav = document.querySelector('nav').getBoundingClientRect().bottom, dock = document.querySelector('.dock').getBoundingClientRect().top; return { wide: Math.round(r.width), drawn: Math.round(s.viewBox.baseVal.width), whole: r.top >= nav && r.bottom <= dock }; }, q), sizes = [];
    for (const h of size[2] ? [500, 700, 440, 600] : [560, 700, 520, 600]) { const ms = await fits(p, q, 1023, h), s = { ...await see(), ms }; sizes.push(s.wide); check(Math.abs(s.wide - s.drawn) <= 1, `${tag} board ${n} in a window made ${h} px high: drawn for its size`, JSON.stringify(s)); }
    check(sizes[2] < sizes[0] && sizes[0] < sizes[1], `${tag} board ${n}: a lower window has a smaller chart`, sizes.join());
    for (const [w, h] of windows) { await fits(p, q, w, h); await p.evaluate(() => scrollTo(0, 0)); await p.locator('#play').click(); const s = await see(); check(s.whole, `${tag} board ${n} in a window of ${w}x${h}: played, the whole chart is between the tabs and the dock`, JSON.stringify(s)); await p.locator('#play').click(); }
    await p.close();
  }
  const p = await at(1); await fits(p, '#clock', 900, 800); await calm(p);
  for (const n of [2, 3, 4, 5, 1]) {
    const times = await p.evaluate(async n => { const s = document.querySelector(['#clock', '#flow', '#map', '#surv', '#lens'][n - 1]); let k = 0; const o = new MutationObserver(l => { k += l.length; }); o.observe(s, { attributes: true, attributeFilter: ['viewBox'] }); document.querySelectorAll('nav button')[n - 1].click(); await new Promise(r => setTimeout(r, 300)); k += o.takeRecords().length; o.disconnect(); return k; }, n);
    check(times === 1, `${tag} board ${n} is drawn once when it comes up`, `${times} times`);
  }
  await p.close(); check(!log.length, `${tag} a low window: no console errors`, log.join(' | ')); await ctx.close();
}

/* board 1's reading card under every topic, lead, year, month and kind, and a topic with each of the others; shared out among a few
   pages, since every selection draws the board anew */
async function cards(browser, tag, size) {
  const list = selections(load()), share = Array.from({ length: 3 }, (_, i) => list.filter((_, k) => k % 3 === i)), { ctx, at, log } = await phone(browser, size);
  const wrong = (await Promise.all(share.map(async part => { const p = await at(1); await p.evaluate(KIT); return misread(load(), part, await p.evaluate(CARDS, [part, copy.LEAD])); }))).flat();
  check(list.length > 150 && !wrong.length && !log.length, `${tag} ${size[0]} board 1: the reading card under ${list.length} selections, five lines at most, nothing cut off, and the words in the middle of the clock and the ring`, `${wrong.length}: ` + [...wrong.slice(0, 4), ...log].join(' | ')); await ctx.close();
}

/* board 2 under its three lenses and the same selections, a page to each lens */
async function flows(browser, tag, size) {
  const list = selections(load()), { ctx, at, log } = await phone(browser, size);
  const wrong = (await Promise.all(['l', 'x', 'r'].map(async v => { const p = await at(2); await p.evaluate(KIT); return misflow(load(), copy, v, list, await p.evaluate(FLOWS, [list, v, copy.LEAD])); }))).flat();
  check(list.length > 150 && !wrong.length && !log.length, `${tag} ${size[0]} board 2: its three lenses under ${list.length} selections, the figures of the data, no label on another or out of the drawing`, `${wrong.length}: ` + [...wrong.slice(0, 4), ...log].join(' | ')); await ctx.close();
}

/* board 3 under the same selections, shared out among three pages */
async function maps(browser, tag, size) {
  const list = selections(load()), share = Array.from({ length: 3 }, (_, i) => list.filter((_, k) => k % 3 === i)), { ctx, at, log } = await phone(browser, size);
  const wrong = (await Promise.all(share.map(async part => { const p = await at(3); await p.evaluate(KIT); return mismap(load(), copy, part, await p.evaluate(MAPS, [part, copy.LEAD])); }))).flat(), p = await at(3); await p.evaluate(KIT);
  for (const [r] of copy.READS.slice(1)) wrong.push(...mismap(load(), copy, FEW, await p.evaluate(MAPS, [FEW, copy.LEAD, r]), r).map(w => r + ' ' + w));
  check(list.length > 150 && !wrong.length && !log.length, `${tag} ${size[0]} board 3: the map under ${list.length} selections, and its two other readings, the figures of the data, and every word clear of the rest`, `${wrong.length}: ` + [...wrong.slice(0, 4), ...log].join(' | ')); await ctx.close();
}

/* the window of events as a sheet: every search and the turning points alone; the field where the keyboard leaves it in sight, whatever is left of the
   list; and its buttons as tall as a finger needs */
async function sheet(browser, tag, size) {
  const { ctx, at, log } = await phone(browser, size), D = load(), p = await at(1), who = `${tag} ${size.join('x')} the events' sheet`, box = q => p.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); return { top: Math.round(r.top), foot: Math.round(r.bottom), high: Math.round(r.height) }; }, q);
  const up = async () => { await p.waitForTimeout(320); return box('#dlg'); }, wrong = [];
  await p.locator('#list').tap(); await up();
  for (const [find, only] of SEARCHES.flatMap(q => [[q, false], [q, true]])) { await p.evaluate(SIFT, [find, only]); wrong.push(...mislisted(D, D.ev, await p.evaluate(LISTED), find, only)); }
  check(!wrong.length, `${who} under ${SEARCHES.length} searches: by year, each event with its badge`, `${wrong.length}: ` + wrong.slice(0, 3).join(' | '));
  const faint = await p.evaluate(FAINT); check(!faint.length, `${who}: the pressed button can be read`, faint.join(' | '));
  const low = await p.evaluate(() => [...document.querySelectorAll('#dlg header button,#dq')].filter(n => n.getClientRects().length && n.getBoundingClientRect().height < 40).map(n => n.id)), type = await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#dq')).fontSize));
  check(!low.length && type >= 16, `${who}: its field and buttons are 40px tall or more, and the field's type 16px, or Safari would zoom in`, `${low.join()} ${type}`); if (SHOTS) await p.screenshot({ path: join(SHOTS, `${tag}-${size[0]}-sheet.png`) });
  await p.goBack(); await p.waitForTimeout(200);
  // a short list, sifted: the sheet hangs from the bottom, and must not shrink to its last event under the keyboard
  await p.locator('.yrs button[data-v="2016"]').tap(); await p.locator('.dock .now').tap(); const was = await up(), m = await box('#dm'); await p.locator('#dm').tap(); const kept = await up(), same = await box('#dm');
  check(Math.abs(kept.high - was.high) < 2 && Math.abs(same.top - m.top) < 2, `${who}: the turning points alone, and its button stays under the finger`, JSON.stringify([was, kept, m, same]));
  await p.locator('#dq').tap(); await p.locator('#dq').fill('لا يوجد هذا'); const none = await up(), field = await box('#dq'); check(none.foot >= size[1] - 1 && field.foot < size[1] * .5, `${who}: with nothing left, the field is still in the upper half of the screen`, JSON.stringify([none, field]));
  await p.locator('#dq').press('Enter'); check(await p.evaluate(() => document.querySelector('#dlg').open && document.activeElement.id !== 'dq'), `${who}: the keyboard's search key puts the keyboard away, and leaves the sheet open`);
  await p.goBack(); await p.waitForTimeout(200); check(await p.evaluate(() => !document.querySelector('#dlg').open) && /#1$/.test(p.url()), `${who}: Back closes it from a search too`, p.url());
  await p.locator('.dock .now').tap(); const again = await up(), s = await p.evaluate(LISTED); check(again.high === was.high && s.field === '' && !s.on && !mislisted(D, D.ev.filter(e => e.y === 2016), s).length, `${who}: opened again it is as tall as its list, with an empty field`, JSON.stringify([again, was, s.field]));
  check(!log.length, `${who}: no console errors`, log.join(' | ')); await ctx.close();
}

async function touch(browser, tag) {
  const { ctx, at, log } = await phone(browser, [390, 664]), ok = (c, w, d) => check(c, `${tag} touch: ${w}`, d);
  const kpi = p => p.locator('.kpi b').allTextContents().then(a => a.join()), dlg = p => p.evaluate(() => document.querySelector('#dlg').open ? document.querySelectorAll('#dl li').length : 0);
  const now = p => p.locator('.dock .now').innerText().then(s => s.replace(/\s+/g, ' ')), tip = p => p.evaluate(() => { const t = document.querySelector('#tip'); return t.style.display === 'block' ? t.textContent : ''; });
  await few(3, [
    async () => {
      const p = await at(1);
      ok(await kpi(p) === '242,54,64,47', 'board 1 opens with the reference figures', await kpi(p));
      ok(await p.locator('.dock .sel').isHidden(), 'nothing is announced as selected at first');
      ok(await p.locator('#print').count() === 1 && await p.locator('#print').isHidden(), 'the printing of the five boards is the laptop\'s alone');
      await p.locator('.kpi button').nth(1).tap(); ok((await kpi(p)).startsWith('54,54,'), 'a number filters to its events', await kpi(p));
      await p.locator('.kpi button').nth(1).tap(); ok(await kpi(p) === '242,54,64,47', 'the same number again shows all', await kpi(p));
      // December: a tap in the middle of its rings, where a finger lands
      const c = await p.locator('#clock').boundingBox(), P = c.width / 2; await p.locator('#clock').scrollIntoViewIfNeeded(); const q = await p.locator('#clock').boundingBox();
      await p.touchscreen.tap(q.x + P - .45 * P * Math.sin(Math.PI / 12), q.y + P - .45 * P * Math.cos(Math.PI / 12));
      ok((await kpi(p)).startsWith('50,') && /ديسمبر/.test(await now(p)), 'a tap on a month of the clock selects it, and the dock says so', await kpi(p) + ' ' + await now(p));
      await p.locator('.dock .now').tap(); ok(await dlg(p) === 50, 'the dock opens the 50 events of December', await dlg(p));
      await p.goBack(); await p.waitForTimeout(200); ok(await dlg(p) === 0 && /#1$/.test(p.url()), 'Back closes the sheet and stays on the board', p.url());
      await p.locator('.dock .now').tap(); await p.locator('#dx').tap(); await p.waitForTimeout(200); ok(await dlg(p) === 0 && (await kpi(p)).startsWith('50,'), 'the button closes it too, the selection kept');
      // the copy icon beside «clear», the newer way refused; the clipboard is a stand-in
      await p.evaluate(CLIPBOARD, 'hand'); await p.locator('.dock #copy').tap(); await p.waitForFunction(s => document.querySelector('#tip').textContent === s, SAID.done);
      ok(await p.evaluate(() => __copied.join()) === 'hand ' + p.url().split('#')[0] + '#1:mo=12' && await p.getByRole('button', { name: 'نسخ رابط العرض' }).count() === 1, 'the dock copies the link to December, by an icon with a name', await p.evaluate(() => __copied.join()));
      await p.locator('#clear').tap(); ok(await kpi(p) === '242,54,64,47', '«clear» brings back the decade', await kpi(p));
      await p.locator('.next').tap(); ok(/#2$/.test(p.url()) && await p.evaluate(() => document.querySelector('h1').getBoundingClientRect().top < innerHeight / 3 && document.querySelector('h1').getBoundingClientRect().top > 0), 'the last button leads to board 2, at its headline', p.url());
      await p.close();
    },
    async () => {
      // the years played to their end over a chosen topic: the dock says again what is selected
      const p = await at(1), sel = p.locator('.dock .sel'); const row = topicOrder(load()).join(), order = async w => ok((await p.evaluate(ORDER)).join() === row, `the topics in the decade's order ${w}`, (await p.evaluate(ORDER)).join()); await order('at the opening'); ok(await p.evaluate(MEAN) === .403, 'the average month is a ring on the scale of the bars', await p.evaluate(MEAN));
      await p.selectOption('#topic', 'n'); ok(await sel.isVisible(), 'a chosen topic is named in the dock'); await order('with a topic chosen');
      await p.locator('#play').tap(); await p.waitForFunction(() => document.querySelector('.kpi').hasAttribute('aria-busy')); ok(await sel.isHidden(), 'not while the years play'); await order('while the years play');
      await p.waitForFunction(() => !document.querySelector('.kpi').hasAttribute('aria-busy'), null, { timeout: 25000 }); ok(await sel.isVisible() && (await kpi(p)).startsWith('51,') && await p.locator('#copy').isVisible(), 'and again once they end', await kpi(p)); await p.close();
    },
    async () => {
      // the official figures: a sheet like the events', led by the selected topic, closed by Back or by its button
      const p = await at(1), see = async first => { await p.locator('#official').tap(); return misshown(await p.evaluate(WINDOW), first).join(' | '); }, shut = async () => { await p.waitForTimeout(200); return !(await p.evaluate(WINDOW)).open && /#1$/.test(p.url()); };
      let off = await see(); ok(!off, 'the official figures open as a sheet, each with its period and source', off); await p.goBack(); ok(await shut(), 'Back closes them and stays on the board', p.url());
      await p.selectOption('#topic', 'c'); off = await see(load().names.c); ok(!off, 'with the centre selected its own come first', off); await p.locator('#ctx header button').tap(); ok(await shut() && (await kpi(p)).startsWith('47,'), 'the button closes them too, the selection kept', await kpi(p)); await p.close();
    },
    async () => {
      // what has nothing to open: an empty cell of the heat map says so at a tap; with no event left, the dock's button is out of use and has no arrow
      const p = await at(1), cell = p.locator('#heat button.c:empty').first(); await cell.evaluate(n => n.scrollIntoView({ block: 'center' })); await calm(p); const r = await cell.boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
      ok(/20\d\dلا أحداث$/.test(await tip(p)) && await dlg(p) === 0, 'a tap on an empty cell of the heat map says that it has no events, and opens nothing', await tip(p));
      const D = load(), T = Object.keys(D.names).find(t => !D.ev.some(e => e.t === t && e.y === 2016)), look = () => p.evaluate(() => { const b = document.querySelector('.dock .now'); return [b.disabled, getComputedStyle(b, '::after').content !== 'none', b.querySelector('b').textContent].join(); });
      await p.selectOption('#topic', T); const some = await look(); await p.locator('.yrs button[data-v="2016"]').tap(); ok(/^false,true,/.test(some) && await look() === 'true,false,لا أحداث', 'with no event left, the dock says so, and its button is out of use', `${some}; ${await look()}`); await p.close();
    },
    async () => {
      // a link opened in this tab, over an open sheet too: the page follows its address
      const p = await at(1), go = async h => { await p.goto(URL_ + h); await calm(p); }, is = async () => [await kpi(p), await p.evaluate(() => location.hash + document.body.dataset.b), await dlg(p)].join(' ');
      await go('#3'); ok(await is() === '242,54,64,47 #32 0', 'a link in an open tab, #3: the third board', await is()); await go('#1:k=c,y=2021-2026'); ok((await is()).startsWith('30,') && (await is()).endsWith(' #10 0') && /^30 /.test(await now(p)), 'then #1:k=c,y=2021-2026: the first with its 30 events, and the dock says so', await is());
      await p.locator('.dock .now').tap(); ok(await dlg(p) === 30, 'its sheet opens', await dlg(p)); await go('#3:t=n'); ok((await is()).startsWith('51,') && (await is()).endsWith(' #32 0'), 'a link over the open sheet closes it and leads to its board', await is());
      await p.locator('.dock .now').tap(); await p.goBack(); await p.waitForTimeout(200); ok((await is()).startsWith('51,') && (await is()).endsWith(' #32 0'), 'and Back still closes a sheet, the selection kept', await is()); await p.close();
    },
    async () => {
      // board 3's readings: a place's associations are read by a tap and open nothing; its events open in the reading of the rate
      const p = await at(3), read = v => p.locator(`#read button[data-v="${v}"]`), place = q => p.locator(`#map g[data-p="${q}"]`);
      await read('npo').tap(); await place('hj').tap(); ok(await tip(p) === 'الحجرة16 جمعية في نوفمبر 2026. 13.18 لكل 10 آلاف نسمة (السكان 12,136، تعداد 2022).' && await dlg(p) === 0, 'a tap on a place says its associations, and opens nothing', await tip(p));
      await read('pop').tap(); ok(await tip(p) === '', 'another reading puts that away', await tip(p)); await place('hj').tap(); ok(await dlg(p) === 7 && await tip(p) === '', 'a tap on a place opens its events in the reading of the rate', await dlg(p)); await p.close();
    },
    async () => {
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
    },
    async () => {
      const p = await at(2); await p.locator('#flow g[role=button]', { hasText: 'مركز التأهيل' }).last().tap(); ok(await dlg(p) === 47 && await p.locator('#pin').isHidden() && !await p.locator('#flow [aria-pressed]').count(), 'board 2: one tap on a topic\'s label opens its 47 events, and pins nothing', await dlg(p));
      // a touch beside a ribbon thinner than 4 px opens its events. The points are found apart from the page, on a grid of what lies under each: bare ground, 3 to 6 px from the
      // ribbon and 4 px more from anything else (further off, near()'s sixteen directions may step over a ribbon of 2 px); and ground with nothing within 16 px. The click is sent to the point itself: the engine may move a tap to a target of its own choice
      await p.goBack(); await p.waitForTimeout(200); const beside = await p.evaluate(async () => {
        const s = document.querySelector('#flow'); scrollTo(0, scrollY + s.getBoundingClientRect().top - 70); const box = s.getBoundingClientRect(), G = 2, W = Math.floor(box.width / G), H = Math.floor((innerHeight - 130 - box.top) / G), at = (i, j) => [box.left + i * G + .5, box.top + j * G + .5];
        const under = Array.from({ length: H }, (_, j) => Array.from({ length: W }, (_, i) => { const n = document.elementFromPoint(...at(i, j)); return n?.closest('.hit') || (n?.closest('svg') === s ? null : n); })), num = (d, re) => +d.match(re)[1];
        const thin = [...s.querySelectorAll('path.hit')].filter(q => { const d = q.getAttribute('d'); return num(d, /V([\d.]+)/) - num(d, / ([\d.]+)V/) < 4; }), near = [], bare = [];
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { if (under[j][i]) continue; const by = new Map(); for (let y = Math.max(0, j - 8); y < Math.min(H, j + 9); y++) for (let x = Math.max(0, i - 8); x < Math.min(W, i + 9); x++) { const n = under[y][x], d = G * Math.hypot(x - i, y - j); if (n && d < (by.get(n) ?? 99)) by.set(n, d); }
          const [[n, d], [, other]] = [...[...by].sort((a, b) => a[1] - b[1]), [null, 99], [null, 99]]; if (d > 16 && bare.length < 5 && i > 8 && i < W - 8) bare.push(at(i, j)); else if (thin.includes(n) && d >= 3 && d <= 6 && other >= d + 4 && near.filter(a => a.n === n).length < 2) near.push({ at: at(i, j), n }); }
        const dlg = document.querySelector('#dlg'), wait = ms => new Promise(r => setTimeout(r, ms)), press = async (n, x, y) => { n.dispatchEvent(new MouseEvent('click', { bubbles: x != null, clientX: x, clientY: y })); await wait(20); const was = dlg.open ? document.querySelector('#dt').textContent : ''; if (dlg.open) { dlg.close(); do await wait(20); while (history.state?.sheet); } return was; };
        const wrong = [], here = q => [document.elementFromPoint(...q), ...q]; for (const { at: q, n } of near) { const want = await press(n), is = await press(...here(q)); if (!want || is !== want) wrong.push(`«${is}», not «${want}»`); } for (const q of bare) { const is = await press(...here(q)); if (is) wrong.push(`far from all: «${is}»`); }
        return { thin: thin.length, near: near.length, bare: bare.length, wrong };
      }); ok(beside.thin > 10 && beside.near >= 5 && beside.bare > 2 && !beside.wrong.length, 'board 2: a touch beside a thin ribbon opens its events, and one far from all opens nothing', JSON.stringify(beside).slice(0, 400));
      await p.close(); const m = await at(3); await m.locator('#map g[role=button]', { hasText: 'المخواة' }).tap(); ok(await dlg(m) === 9, 'board 3: a place opens its 9 events', await dlg(m)); await m.close();
    },
    async () => {
      const p = await at(4), title = () => p.locator('#dt').textContent(), back = async () => { await p.goBack(); await p.waitForTimeout(200); };
      await p.locator('#co>button:not(.lb)', { hasText: '8' }).tap(); ok(await title() === 'فوج 2019، سنة 2019، ظهر 8 من 8: 9 أحداث' && await dlg(p) === 9 && !(await tip(p)), 'board 4: a tap on a matrix cell opens its events, and the title says what the cell counts', await title());
      await back(); ok(await dlg(p) === 0 && /#4$/.test(p.url()), 'board 4: Back closes them and stays on the board', p.url());
      await p.locator('#surv rect[fill="transparent"]').nth(7).tap(); ok(await title() === LISTS[7] && await dlg(p) === 74 && !(await tip(p)), 'board 4: a tap on the curve opens the events of its programmes, and the title says how many by both definitions', await title()); await back();
      await p.locator('#co>div:not(.note)[style]').first().tap(); ok(/^فوج 2017، سنة 2018ظهر 0 من 2$/.test(await tip(p)) && await dlg(p) === 0, 'board 4: a tap on a grey cell explains it, and opens nothing', await tip(p));
      await p.close(); const e = await at(5); await e.locator('#lens rect[fill="transparent"]').nth(3).tap(); ok(await e.locator('#yc .yy').textContent() === '2019', 'board 5: a tap on a year opens its card'); ok(!(await tip(e)), 'and leaves no tooltip behind', await tip(e));
      // each year's card, and the button that leads to the register's own events
      const D = load(), five = expected(D, copy)[5]; for (const [i, { y }] of D.xl.entries()) {
        await e.locator('#lens rect[fill="transparent"]').nth(i).tap(); const off = differ(await e.evaluate(READ), { ...five, ...yearCard(D, y) }); await e.locator('#yc .clr').tap(); const s = await e.evaluate(LISTED), wrong = mislisted(D, meets(D, y), s);
        ok(!off.length && !wrong.length && s.title.startsWith(`التقاء الإمارة بالوزارة في سجل القطاع، ${y}: `), `board 5, ${y}: its card, and the register's events that its button opens`, [...off, ...wrong, s.title].slice(0, 3).join(' | ')); await e.goBack(); await e.waitForTimeout(200); }
      ok(/#5$/.test(e.url()), 'board 5: Back stays on it', e.url()); await e.close();
    },
  ]);
  ok(!log.length, 'no console errors', log.join(' | '));
  await ctx.close();
}

/* board 4's cells on the narrowest phone, where they are 24 px wide: every one is hit by a finger 9 px off its middle, and opens its own events. Shared out among three pages */
async function thumbs(browser, tag) {
  const { ctx, at, log } = await phone(browser, [360, 600]), want = cells(load()), wrong = [], share = Array.from({ length: 3 }, (_, i) => want.map((c, k) => [c, k]).filter(([, k]) => k % 3 === i));
  await Promise.all(share.map(async part => { const p = await at(4), all = p.locator('#co>button:not(.lb)');
    for (const [c, k] of part) { const b = all.nth(k); await b.scrollIntoViewIfNeeded(); const r = await b.boundingBox(); await p.touchscreen.tap(r.x + r.width / 2 + (k % 2 ? 9 : -9), r.y + r.height / 2); const is = await p.waitForFunction(() => document.querySelector('#dlg').open && document.querySelector('#dt').textContent + '|' + document.querySelectorAll('#dl li').length, null, { timeout: 2000 }).then(h => h.jsonValue(), () => 'nothing');
      if (!is.startsWith(`فوج ${c.c}، سنة ${c.y}، ظهر ${c.on} من ${c.of}: `) || !is.endsWith('|' + c.ev.length)) wrong.push(`${c.c}, ${c.y} opens ${is}`); await p.evaluate(() => document.querySelector('#dlg').close()); await p.waitForFunction(() => !history.state?.sheet); } }));
  check(want.length === 45 && !wrong.length && !log.length, `${tag} 360 board 4: the 45 cells of the matrix, each hit 9 px off its middle, open their own events`, [...wrong.slice(0, 3), ...log].join(' | ')); await ctx.close();
}

/* iPhone Pro Max and a common iPhone, the whole screen and what Safari's bars leave of it; and one held on its side */
const FRAMES = [[430, 932], [430, 740], [390, 844], [390, 664], [844, 340]];
/* the boards that play: drawing, card, does the drawing count when the card is too tall, which way it leans; the first step's numbers; how long a step takes */
const CHARTS = { 1: ['#clock', '#b0>.card', true, .5], 3: ['#map', '#b2>.draw', false, .5] }, TICKS = { 1: 1100, 3: 1100 }, KEY = 'ten-years-intro', ENDS = '.kpi button';
const FIRST = { 1: '8 1 2 1', 3: '8 1 2 1' }, LAST = '242 54 64 47';
/* what drops the opening: a press that leaves the whole decade on screen, or is followed by one that brings it back */
const TAKEN = { 'a play to its end': p => p.locator('#play').tap().then(() => playing(p, true)).then(() => playing(p, false, 9000)), 'a year picked in the dock': p => p.locator('.yrs button').nth(3).tap().then(() => p.locator('#clear').dispatchEvent('click')) };

/* The chart that plays, brought between the tabs and the dock. The page writes down every step it draws, and where the chart stood in that
   very moment: a slow machine cannot make the check miss one, or see it late. Options: visited (the opening is spent), pace (the steps
   faster or slower than they are), old (an older Safari: no scrollend, nothing that keeps the page in place when a line above it comes or
   goes), stuck (a glide that stops after its first pixel), busy (a phone with its hands full: the glide starts 250 ms late, then one long frame
   hides it until after the look at 420 ms; what fell due meanwhile runs first, and the next frame comes that many ms later. Chromium then adds
   the way it has glided unseen to wherever a jump has put the page), past (the first jump lands that far beyond its place, in any engine),
   grab (and a finger takes the page there) */
const WATCH = ([svg, card, key, { visited = true, pace = 1, old, stuck, busy, past, grab }]) => {
  if (location.protocol === 'about:') return;
  const every = window.setInterval, to = window.scrollTo; window.setInterval = (f, ms) => every(f, ms / pace);
  if (visited) sessionStorage.setItem(key, 1);
  window.__glides = 0; window.scrollTo = (...a) => {
    const glide = a[0]?.behavior === 'smooth'; if (glide) { __glides++; __aim = a[0].top; }
    if (glide && stuck) to.call(window, 0, scrollY + 1); else if (!glide && __glides && past) { to.call(window, 0, a[1] + past); past = 0; if (grab) document.querySelector('.stage').dispatchEvent(new Event('touchstart', { bubbles: true })); } else to.apply(window, a);
    if (glide && busy) hog();
  };
  /* __far: the furthest the page was seen before the years went on */
  window.__aim = window.__far = 0; addEventListener('scroll', () => { if (__steps.length < 3) __far = Math.max(__far, Math.round(scrollY)); });
  const due = new Map(), set = window.setTimeout, clear = window.clearTimeout, spin = until => { while (performance.now() < until); };
  if (busy) { window.setTimeout = (f, ms = 0, ...a) => { const id = set(() => { due.delete(id); f(...a); }, ms); due.set(id, { at: performance.now() + ms, f: () => f(...a) }); return id; }; window.clearTimeout = id => { due.delete(id); clear(id); }; }
  const hog = () => {
    const t0 = performance.now(), { port1, port2 } = new MessageChannel(), overdue = () => { for (const [id, x] of [...due]) if (performance.now() >= x.at) { clearTimeout(id); x.f(); } };
    port1.onmessage = () => { const end = performance.now() + busy; do overdue(); while (performance.now() < end); }; spin(t0 + 250); requestAnimationFrame(() => requestAnimationFrame(() => { port2.postMessage(0); spin(t0 + 440); }));
  };
  if (old) { addEventListener('scrollend', e => e.stopImmediatePropagation(), true); addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: '*{overflow-anchor:none!important}' }))); }
  window.__steps = []; window.__now = () => {
    const q = s => document.querySelector(s).getBoundingClientRect(), s = q(svg), c = q(card), sticky = getComputedStyle(document.querySelector('.top')).position === 'sticky';
    return { at: Math.round(performance.now()), y: Math.round(scrollY), top: Math.round(s.top), foot: Math.round(s.bottom), h: Math.round(s.height), card: Math.round(c.top), cardH: Math.round(c.height), nav: sticky ? Math.round(q('nav').bottom) : 0, dock: Math.round(q('.dock').top), run: document.querySelector('#play').textContent === 'إيقاف', kpi: [...document.querySelectorAll('.kpi b')].map(n => n.textContent).join(' ') };
  };
  new MutationObserver(() => { if (!document.querySelector('.dock .yrs button')) return; const k = [...document.querySelectorAll('.yrs [aria-pressed=true]')].map(n => n.textContent).join() + document.querySelector('.kpi').textContent; if (k !== __steps.at(-1)?.k) __steps.push({ k, ...__now() }); }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
};
/* asked by the clock, not at every drawn frame: Safari's engine on a slow machine may draw none for seconds */
const steps = (p, n) => p.waitForFunction(n => __steps.length >= n, n, { polling: 50, timeout: 30000 }).then(() => p.evaluate(() => __steps)), nowAt = p => p.evaluate(() => __now()), fresh = p => p.evaluate(() => { __steps.splice(0, __steps.length - 1); });
/* the button pressed from within the page, in one moment with what is read after it: on a slow machine Playwright's tap may take longer than the years */
const press = (p, top) => p.evaluate(top => { if (top) scrollTo(0, 0); document.querySelector('#play').click(); return __now(); }, top);
const playing = (p, on, ms = 4000) => p.waitForFunction(on => __now().run === on, on, { timeout: ms, polling: 50 }).then(() => true, () => false), toChart = p => p.evaluate(q => document.querySelector(q).scrollIntoView({ block: 'center' }), CHARTS[1][0]);
const room = s => s.dock - s.nav - 16, near = (a, b) => Math.abs(a - b) <= 3;
/* where the chart must stand: the card in the middle of the room between the tabs and the dock; of a taller card, its drawing; what is taller than the room leans */
const framed = (n, s) => { const [, , own, lean] = CHARTS[n], [top, h] = s.cardH > room(s) && own ? [s.top, s.h] : [s.card, s.cardH], free = room(s) - h; return near(top, s.nav + 8 + free * (free < 0 ? lean : .5)) || free >= 0 && s.y > 0 && Math.abs(top - (s.nav + 8 + free / 2)) <= 24; };
const inView = s => Math.min(s.foot, s.dock - 8) - Math.max(s.top, s.nav + 8) >= Math.min(.7 * s.h, .95 * room(s)) - 2;
const say = s => JSON.stringify({ y: s.y, chart: [s.top, s.foot], card: s.card, tabs: s.nav, dock: s.dock, run: s.run, kpi: s.kpi });
/* a finger drawn up the screen, from a point: Chromium only, Playwright has no moving finger in WebKit */
const swipe = async (p, x, y, by) => { const cdp = await p.context().newCDPSession(p), send = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); await send('touchStart', y); for (let i = 1; i <= 9; i++) { await send('touchMove', y - by * i / 9); await p.waitForTimeout(12); } await send('touchEnd'); };

/* the jobs of one screen size, each with a window of its own */
function framing(browser, tag, size) {
  const who = (n, w) => `${tag} ${size.join('x')} board ${n}: ${w}`, side = size[0] > size[1];
  const page = async (n, o = {}) => {
    const [svg, card] = CHARTS[n], c = await phone(browser, size, o.motion || 'no-preference'); await c.ctx.addInitScript(WATCH, [svg, card, KEY, o]); const p = await c.at(n); await p.waitForFunction(() => __steps.length > 0);
    return { p, done: async () => { check(!c.log.length, who(n, 'no console errors while it is framed'), c.log.join(' | ')); await c.ctx.close(); } };
  };
  const boards = Object.keys(CHARTS).map(Number).flatMap(n => [
    ...[false, true].map(old => async () => {
      // the first step at once, then the way there, then the years to their end, a little faster than they are
      const { p, done } = await page(n, { old, pace: Math.max(1, TICKS[n] / 250) }), note = old ? ' (older Safari)' : ''; await fresh(p); await p.locator('#play').tap(); await p.waitForFunction(() => __steps.length > 5 && !__now().run, null, { polling: 50, timeout: 30000 });
      const s = [...await p.evaluate(() => __steps), await nowAt(p)], [, a, b] = s, rest = s.slice(2), tops = rest.map(x => CHARTS[n][2] ? x.top : x.card);
      check(a.y === 0 && a.run && a.kpi === FIRST[n], who(n, 'the press draws the first step and turns the button at once' + note), say(a));
      check(await p.evaluate(() => __glides) === 1, who(n, 'one glide takes the page there' + note));
      check(framed(n, b), who(n, 'the page has come to the chart before the years go on' + note), say(b));
      if (n === 1 && b.h <= room(b)) check(b.foot <= b.dock - 8 && b.top >= b.nav + 8, who(n, 'with the whole drawing in view, its first year among it' + note), say(b));
      check(Math.max(...tops) - Math.min(...tops) <= 1, who(n, `and keeps its place to the end of the ${rest.length} steps${note}`), `its top at ${[...new Set(tops)]}`); await done();
    }),
    async () => {
      // no step shorter than half a second, so that the years are still going when they are held
      const tick = Math.max(500, TICKS[n]), { p, done } = await page(n, { pace: TICKS[n] / tick }); await fresh(p); await p.locator('#play').tap(); const s = await steps(p, 3);
      const held = await press(p); await p.waitForTimeout(tick + 300); const later = await nowAt(p); check(!held.run && later.kpi === held.kpi && near(held.top, s.at(-1).top) && later.top === held.top, who(n, 'a hold holds, and the chart does not move'), say(held));
      await fresh(p); await p.evaluate(() => { __glides = 0; }); await press(p); const g = await steps(p, 3), glides = await p.evaluate(() => __glides);
      check(!glides && g[2].run && Math.abs(g[2].top - g[1].top) <= 1, who(n, 'played on from there it starts at once: the chart is in its place, and nothing is scrolled'), `${glides} glides, ${say(g[2])}`);
      await press(p, true); await p.waitForTimeout(600); const z = await nowAt(p); check(!z.run && z.y === 0, who(n, 'a hold never moves the page, wherever it stands'), say(z)); await done();
    },
    async () => {
      const { p, done } = await page(n); await fresh(p); await p.evaluate(() => new Promise(r => { const b = document.querySelector('#play'); b.click(); setTimeout(() => { b.click(); r(); }, 90); })); await p.waitForTimeout(TICKS[n] + 1100); const s = await p.evaluate(() => __steps), z = await nowAt(p);
      check(s.length === 2 && !z.run && z.kpi === FIRST[n], who(n, 'a second press while the page is on its way calls the start off'), `${s.length} steps, ${say(z)}`);
      await fresh(p); await p.locator('#play').tap(); await steps(p, 3); await p.locator('nav button').nth(n % 5).tap(); await p.waitForTimeout(TICKS[n] + 300); check(!(await nowAt(p)).run, who(n, 'and leaving the board ends it')); await done();
      // and pressed in the moment between a look's clock and the frame it waits for
      const q = await page(n, { stuck: true }); await fresh(q.p); const late = await q.p.evaluate(() => new Promise(r => { const b = document.querySelector('#play'), raf = window.requestAnimationFrame; b.click(); window.requestAnimationFrame = f => { window.requestAnimationFrame = raf; const id = raf(f); b.click(); r(true); return id; }; setTimeout(r, 3000, false); }));
      await q.p.waitForTimeout(TICKS[n] + 300); const w = await nowAt(q.p); check(late && !w.run && w.kpi === FIRST[n], who(n, 'nor does a look that was already due start them after the second press'), `${late ? 'pressed' : 'no look came'}, ${say(w)}`); await q.done();
    },
    async () => {
      const { p, done } = await page(n, { motion: 'reduce' }); const z = await p.evaluate(() => { document.querySelector('#play').click(); return __now(); }); check(z.run && z.kpi === FIRST[n] && framed(n, z), who(n, 'with reduced motion the page is at the chart in the same moment'), say(z)); await done();
      const q = await page(n, { stuck: true }); await fresh(q.p); await q.p.locator('#play').tap(); const s = await steps(q.p, 3); check(framed(n, s[2]), who(n, 'and where the glide stops on its way, it is there before the years go on'), say(s[2])); await q.done();
      const h = await page(n, { stuck: true }); await fresh(h.p); await h.p.evaluate(() => { document.querySelector('#play').click(); document.querySelector('.stage').dispatchEvent(new Event('touchstart', { bubbles: true })); }); const u = await steps(h.p, 3); check(u[2].y === 1, who(n, 'but a finger that has taken the page keeps it'), say(u[2])); await h.done();
    },
    ...[1, 200].map(busy => async () => {
      const { p, done } = await page(n, { busy }); await fresh(p); await p.locator('#play').tap(); const s = await steps(p, 3), [aim, far] = await p.evaluate(() => [__aim, __far]);
      check(framed(n, s[2]), who(n, `on a busy phone too the page stands at the chart before the years go on, the next frame ${busy} ms after the look`), `aimed at ${aim}: ${say(s[2])}`);
      check(far <= aim + 3, who(n, `and is never seen beyond it, the next frame ${busy} ms after the look`), `aimed at ${aim}, seen at ${far}`); await done();
    }),
    async () => {
      const { p, done } = await page(n, { stuck: true, past: 200 }); await fresh(p); await p.locator('#play').tap(); const s = await steps(p, 3); check(framed(n, s[2]), who(n, 'a jump that lands beyond the chart is set right before the years go on'), `aimed at ${await p.evaluate(() => __aim)}: ${say(s[2])}`); await done();
      const g = await page(n, { stuck: true, past: 200, grab: true }); await fresh(g.p); await g.p.locator('#play').tap(); const u = await steps(g.p, 3), at = await g.p.evaluate(() => __far); check(u[2].y === at && !framed(n, u[2]), who(n, 'unless a finger has taken the page there'), `${at}: ${say(u[2])}`); await g.done();
    },
  ]);
  const opening = [
    async () => {
      // the first visit: the whole decade, still, until the chart has been scrolled into view; the opening slowed down, so that all of this happens in its time
      const { p, done } = await page(1, { visited: false, pace: .4 }); await p.waitForTimeout(1300); const s0 = await p.evaluate(() => __steps), z = await nowAt(p), there = inView(z);
      check(there ? s0.length > 1 : s0.length === 1 && !z.run && z.kpi === LAST, who(1, there ? 'the chart is in view at once, and the opening plays' : 'the first visit keeps the whole decade while the chart is behind the dock'), `${s0.length} steps, ${say(z)}`);
      if (!there) {
        const way = z.top - z.nav - 8 - (room(z) - z.h) / 2; if (tag === 'chromium' && !side) await swipe(p, 200, 480, way * .8); else await p.evaluate(y => scrollTo({ top: y, behavior: 'smooth' }), way);
        if (!await playing(p, true, 2500) && !inView(await nowAt(p))) await toChart(p); // on a busy machine the throw is weak, and the page stops short of the chart
        const s = await steps(p, 4), a = s[1]; check(a.run && a.kpi === FIRST[1] && inView(a) && a.y > 0, who(1, 'scrolled into view, the opening plays from the first year'), say(a)); check(inView(s.at(-1)), who(1, 'and is still in view while it plays'), say(s.at(-1)));
      }
      if (tag === 'chromium') { const r = await p.locator('.yrs button').nth(5).boundingBox(); await swipe(p, r.x + r.width / 2, r.y + r.height / 2, 60); await p.waitForTimeout(150); check((await nowAt(p)).run, who(1, 'a scroll that begins on the years of the dock does not end it')); }
      await p.evaluate(() => scrollBy({ top: -40, behavior: 'smooth' })); await p.waitForTimeout(250); await p.evaluate(() => document.querySelector('#b0 .card h2').click()); await p.waitForTimeout(150); check((await nowAt(p)).run, who(1, 'nor does more scrolling, or a touch on the text'));
      await p.locator(ENDS).first().dispatchEvent('click'); await p.waitForTimeout(100); check(!(await nowAt(p)).run, who(1, 'a press on a control does')); await p.waitForTimeout(700); check(!(await nowAt(p)).run, who(1, 'for good')); await done();
    },
    async () => {
      // gliding past the chart, which stands whole in the band for a while: the opening is not spent on a reader who goes by, and plays when they come back
      const { p, done } = await page(1, { visited: false }), z = await nowAt(p); if (inView(z)) return done();
      const past = await p.evaluate(y => new Promise(r => { const to = Math.min(y, document.documentElement.scrollHeight - innerHeight), t0 = performance.now(); const f = setInterval(() => { const y = Math.min(to, .4 * (performance.now() - t0)); scrollTo(0, y); if (y === to) { clearInterval(f); r(to); } }, 8); }), z.foot + 60);
      const passed = await p.evaluate(() => __steps.length);
      await p.waitForTimeout(400); const w = await nowAt(p); check(passed === 1 && (inView(w) || !w.run && w.kpi === LAST), who(1, 'gliding past the chart, the opening is not spent'), `${past}, ${passed} steps: ${say(w)}`);
      await toChart(p); check(await playing(p, true), who(1, 'and plays when the reader comes back to it'), say(await nowAt(p))); await done();
    },
    ...Object.entries(TAKEN).map(([by, press]) => async () => {
      const { p, done } = await page(1, { visited: false, pace: TICKS[1] / 100 }), z = await nowAt(p); if (inView(z)) return done(); // it has played by now
      await press(p); await playing(p, false); await p.waitForTimeout(200); const kept = await nowAt(p); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(200); await fresh(p); await toChart(p); await p.waitForTimeout(700); const n = await nowAt(p), drawn = await p.evaluate(() => __steps.length); // counted: a fast opening could have come and gone
      check(kept.kpi === LAST && drawn === 1 && !n.run && n.kpi === LAST && inView(n), who(1, `after ${by}, and the whole decade back, the opening is dropped`), `${kept.kpi}; ${say(n)}`); await done();
    }),
    async () => {
      // turned on its side while the opening waits: the tabs no longer stick, and the chart is taller than the room left to it
      const { p, done } = await page(1, { visited: false }), z = await nowAt(p); if (side || inView(z)) return done();
      await p.setViewportSize({ width: size[1], height: size[0] - 60 }); await p.waitForTimeout(400); const still = !(await nowAt(p)).run; await toChart(p); check(await playing(p, true) && still, who(1, 'turned on its side, the opening still waits for the chart, and plays there'), say(await nowAt(p))); await done();
    },
  ];
  return [...boards, ...opening, ...(typeof OWN === 'function' ? OWN(page, who) : [])];
}

for (const e of ENGINES) {
  const browser = await launch(e);
  const only = opt('only', ''), part = k => !only || only === k;
  const run = (f, ...s) => () => f(browser, e, ...s), two = SIZES.slice(1, 3);
  await few(2, [...(part('layout') ? SIZES.map(s => run(layout, s)) : []), ...(part('content') ? [run(content), ...two.flatMap(s => [cards, flows, maps].map(f => run(f, s)))] : []), ...(part('window') ? [...SIZES.filter(s => s[2]).map(s => run(keys, s)), run(low, [1023, 700, 'mouse'], [[560, 500], [1023, 500], [800, 600]]), run(low, [962, 601], [[962, 601], [841, 560], [1000, 700]])] : []), ...(part('touch') ? [run(touch), run(thumbs), ...two.map(s => run(sheet, s))] : [])]);
  await few(6, !part('framing') ? [] : FRAMES.filter(s => [s.join('x'), ''].includes(opt('size', ''))).flatMap(s => framing(browser, e, s)));
  await browser.close();
}
console.log(`\n${bad ? 'FAIL' : 'PASS'}: the phone view in ${ENGINES.join(' and ')}, ${good} checks passed, ${bad} failed.`);
process.exit(bad ? 1 : 0);
