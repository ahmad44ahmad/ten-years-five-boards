// The laptop stage (1560x900, scaled to the window) and print, judged by rules of their own and not by v1's picture.
// At the opening, all five boards at three window sizes and in print: no console error, no outside request, nothing scrolls, no
// chart label on another, no text under 12px on the stage, nothing cut off by its card or the stage, every pressed button
// readable, and the figures of the approved list. Then what a reader does there: the events' dialog and what sifts it, board 5's years, the lenses, board 3's
// years, the order by age, the arrows between boards, the tooltip, a window that grows out of the phone view, the headline
// numbers as filters, and the link to a selection: made, copied (never to the machine's own clipboard) and opened again. And the
// five boards on five pages: each page against what Ctrl+P prints of its board, by its words in the two PDFs and by its picture.
//   node tools/verify/desktop.mjs [--new FILE|URL] [--self-test] [--shots DIR]
// --self-test plants one fault per rule in a copy of the built page; each must be caught by its own message.
// A page that fails is saved as a picture in .verify/out/.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import { ROOT } from '../build.mjs';
import * as copy from '../../src/data/copy.js';
import { ARGS } from './compare.mjs';
import { CALLED, CARDS, CLIPBOARD, CROSSED, FAINT, FEW, FLOWS, IDLE, KIT, LISTED, MAPS, MEAN, MIDDLE, OPENS, ORDER, PINNED, PUBLISHED, READ, REF, SAID, SEARCHES, SIFT, STANDS, THICK, WINDOW, differ, expected, headline, load, meets, middle, miscalled, misflow, mislisted, mismap, misopened, misplaced, misread, misshown, pagesOf, selections, spots, topicOrder, uneven, yearCard } from './figures.mjs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const file = opt('new', join(ROOT, 'dist', 'index.html')), href = f => /^https?:/.test(f) ? f : pathToFileURL(resolve(f)).href;
const OUT = join(ROOT, '.verify', 'out'), SHOTS = opt('shots', '');
[OUT, SHOTS].filter(Boolean).forEach(d => mkdirSync(d, { recursive: true }));
const WANT = expected(load(), copy);
const VIEWS = [[1920, 1080], [1560, 900], [1366, 768], [1560, 900, 'print']];

/* what the page looks like, measured in stage pixels: the scale __K is divided out */
const LAYOUT = () => {
  const K = window.__K || 1, seen = n => { const r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(n).visibility !== 'hidden'; }, svg = n => n.namespaceURI.endsWith('svg');
  const name = n => (n.getAttribute('aria-label') || n.textContent || n.className?.baseVal || n.className || n.tagName).trim().slice(0, 34), size = n => parseFloat(getComputedStyle(n).fontSize);
  const all = [...document.body.querySelectorAll('*')].filter(n => !n.closest('.logo,dialog,script') && seen(n)), words = all.filter(n => [...n.childNodes].some(c => c.nodeType === 3 && c.data.trim()) && size(n));
  const hits = []; for (const s of [...document.querySelectorAll('.board svg')].filter(seen)) { const g = [...s.querySelectorAll('text')].filter(seen).map(n => [name(n), n.getBoundingClientRect()]);
    g.forEach(([a, r], i) => g.slice(i + 1).forEach(([b, q]) => { const x = Math.min(r.right, q.right) - Math.max(r.left, q.left), y = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top); /* a line box is taller than its letters */ if (x > 2 * K && y > .34 * Math.min(r.height, q.height)) hits.push(`«${a}» on «${b}»`); })); }
  // words whose box has been squeezed to nothing are the worst cut of all, and `seen` passes them by
  const flat = [...document.body.querySelectorAll('.board *,.head *,.ctl *,.foot')].filter(n => !svg(n) && n.getClientRects().length && !seen(n) && getComputedStyle(n).visibility !== 'hidden' && [...n.childNodes].some(c => c.nodeType === 3 && c.data.trim()));
  /* how far a word stands out of a box, in stage pixels */
  const over = (n, box) => { const r = n.getBoundingClientRect(), q = box.getBoundingClientRect(); return Math.max(q.left - r.left, r.right - q.right, q.top - r.top, r.bottom - q.bottom) / K; }, cut = flat.map(n => `${name(n)} (no height left)`);
  for (const n of words) {
    const card = n.closest('.card') || n.closest('.stage') || document.body, out = Math.max(over(n, card), over(n, n.closest('.stage') || document.body));
    if (out > 1) cut.push(`${name(n)} (${out.toFixed(1)}px out of ${card.id || card.className || 'the page'})`);
    // or of its own box: a row squeezed by a card that grew beside it cuts its text from above
    else if (!svg(n) && getComputedStyle(n).display !== 'inline' && (n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1)) cut.push(`${name(n)} (${n.scrollWidth}x${n.scrollHeight} in ${n.clientWidth}x${n.clientHeight}px)`);
  }
  const d = document.documentElement, b = document.body;
  return { fit: d.classList.contains('fit'), scroll: [d.scrollWidth - innerWidth, d.scrollHeight - innerHeight, b.scrollWidth - b.clientWidth, b.scrollHeight - b.clientHeight].map(v => Math.max(0, v)),
    moves: all.filter(n => /auto|scroll/.test(getComputedStyle(n).overflow) && (n.scrollHeight > n.clientHeight + 1 || n.scrollWidth > n.clientWidth + 1)).map(name),
    hits, small: words.filter(n => size(n) < 12).map(n => `${name(n)} ${size(n)}px`), cut };
};

/* one run over one built file: every failure is a line, and the caller decides what a failure means */
async function suite(browser, url, { views = VIEWS, boards = [1, 2, 3, 4, 5, 0 /* the five on paper */], acts = true, shots = true } = {}) {
  const bad = []; let good = 0;
  const check = (ok, what, detail = '') => { if (ok) good++; else bad.push(what + (detail === '' ? '' : ': ' + detail)); return !!ok; };
  const origin = /^https?:/.test(url) ? new URL(url).origin : 'file:';
  const open = async (n, [w, h, media], { hash = '#' + n, motion = 'reduce', fake, before } = {}) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: motion, locale: 'ar-SA', timezoneId: 'Asia/Riyadh' }), log = []; ctx.setDefaultTimeout(10000);
    await ctx.route('**/*', r => { const u = r.request().url(); if (/^(file|data):/.test(u) || u.startsWith(origin)) return r.continue(); log.push('outside request ' + u); return r.abort(); });
    const p = await ctx.newPage(); p.on('pageerror', e => log.push(e.message)); p.on('console', m => m.type() === 'error' && log.push(m.text()));
    if (before) await p.addInitScript(...before);
    if (fake) await p.clock.install({ time: new Date('2026-12-01T09:00:00+03:00') });
    if (media) await p.emulateMedia({ media });
    await p.goto(url + hash); await p.waitForFunction(() => document.querySelector('.kpi')?.childElementCount > 0);
    if (fake) await p.clock.pauseAt(new Date('2026-12-01T09:10:00+03:00')); else await calm(p);
    return { p, log, done: async who => { check(!log.length, `${who}: no console errors or outside requests`, log.join(' | ')); await ctx.close(); } };
  };
  const calm = p => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
  const looks = async (p, who) => {
    const l = await p.evaluate(LAYOUT), was = bad.length;
    check(l.fit, `${who}: the stage is on, not the phone view`);
    check(!l.scroll.some(v => v > 0) && !l.moves.length, `${who}: nothing scrolls`, `${l.scroll.join(', ')}px over ${l.moves.join(' | ')}`);
    check(!l.hits.length, `${who}: no chart label sits on another`, l.hits.slice(0, 4).join(' | '));
    check(!l.small.length, `${who}: no text under 12px on the stage`, l.small.slice(0, 4).join(' | '));
    check(!l.cut.length, `${who}: nothing is cut off by its card`, l.cut.slice(0, 4).join(' | '));
    const faint = await p.evaluate(FAINT); check(!faint.length, `${who}: every pressed button can be read (4.5 or more)`, faint.join(' | '));
    return bad.length === was;
  };
  const kpi = p => p.locator('.kpi b').allTextContents().then(a => a.join()), dlg = p => p.evaluate(() => document.querySelector('#dlg').open ? document.querySelectorAll('#dl li').length : 0);
  const reads = async (p, n, who, want = WANT[n]) => { const d = differ(await p.evaluate(READ), want); return check(!d.length, `${who}: the figures of the approved list`, d.join(' | ')); };

  const jobs = views.flatMap(v => boards.filter(Boolean).map(n => async () => {
    const who = `board ${n} at ${v[0]}x${v[1]}${v[2] ? ' in print' : ''}`, { p, log, done } = await open(n, v), was = bad.length;
    check(await kpi(p) === REF[n], `${who}: the headline numbers read ${REF[n]}`, await kpi(p));
    await reads(p, n, who); await looks(p, who);
    if (n < 4) { const all = await p.evaluate(CALLED), off = miscalled(all); check(all.length === [5, 5, 40][n - 1] && !off.length, `${who}: every button's name says the number it shows`, `${all.length} buttons; ${off.slice(0, 3).join(' | ')}`); }
    if (n === 2) { const off = uneven(await p.evaluate(THICK)); check(!off.length, `${who}: a bar as thick as its group is large`, off.join(' | ')); }
    if (n === 3) { const off = misplaced(await p.evaluate(STANDS)); check(!off.length, `${who}: every place inside its own band`, off.join(' | ')); }
    if (n === 3 && !v[2]) { await p.evaluate(KIT); const g = [{ t: 'g' }], wrong = mismap(load(), copy, g, await p.evaluate(MAPS, [g, copy.LEAD])); check(!wrong.length, `${who}: the caravan joins its named stops, by date`, wrong.join(' | ')); await looks(p, `${who}, with the caravan`); await p.locator('#clear').click(); }
    if (n === 3) { await p.evaluate(KIT); for (const [r, name] of copy.READS.slice(1)) { const wrong = mismap(load(), copy, [{}], await p.evaluate(MAPS, [[{}], copy.LEAD, r]), r); check(!wrong.length, `${who}, read by «${name}»: the figures of the data, and every word of the map clear of the rest`, wrong.join(' | ')); await looks(p, `${who}, read by «${name}»`); } await p.evaluate(() => document.querySelector('#read button').click()); }
    if (n === 4) { const on = await p.evaluate(CROSSED); check(!on.length, `${who}: no word of the curve on its lines`, on.join(' | ')); }
    if (n === 1 && !v[2]) { await p.evaluate(KIT); const some = [{}, { y: [2017, 2017], mo: 5 }, { t: 's', y: [2024, 2024] }], wrong = misread(load(), some, await p.evaluate(CARDS, [some, copy.LEAD])); check(!wrong.length, `${who}: the reading card in five lines at most, and the words in the middle of the drawings`, wrong.join(' | ')); await p.locator('#clear').click(); }
    if (n === 1) { const s = await p.evaluate(IDLE); check(s.empty === 19 && !s.wrong.length, `${who}: the 19 empty cells of the heat map say so, and do not look like buttons`, `${s.empty} empty; ${s.wrong.length} wrong: ${s.wrong.slice(0, 3).join(' | ')}`); }
    if (n === 1 && !v[2]) { await p.locator('#official').click(); const off = misshown(await p.evaluate(WINDOW)); check(!off.length, `${who}: every official figure with its period and source`, off.slice(0, 4).join(' | ')); await p.locator('#ctx header button').click(); check(!(await p.evaluate(WINDOW)).open, `${who}: and its button closes the window`); }
    if (n === 1 && !v[2]) {
      // the window of all the events: under each search, and with the turning points alone
      const D = load(), wrong = []; await p.locator('#list').click();
      for (const [find, only] of SEARCHES.flatMap(q => [[q, false], [q, true]])) { await p.evaluate(SIFT, [find, only]); wrong.push(...mislisted(D, D.ev, await p.evaluate(LISTED), find, only)); }
      check(!wrong.length, `${who}: the window of events under ${SEARCHES.length} searches, by year, each event with its badge`, `${wrong.length}: ` + wrong.slice(0, 3).join(' | ')); const faint = await p.evaluate(FAINT); check(!faint.length, `${who}: the pressed button of the window can be read`, faint.join(' | ')); await p.locator('#dx').click();
    }
    const shot = () => p.screenshot({ path: join(shots && bad.length > was || log.length ? OUT : SHOTS, `desktop-${n}@${v.join('x')}.png`) });
    if (shots && (bad.length > was || log.length || SHOTS)) await shot();
    await done(who);
  }));
  if (boards.includes(0)) jobs.push(...PAPER({ open, check, kpi }), ...(acts ? NARROW({ open, check, calm }) : []));
  if (acts) jobs.push(...ACTS({ browser, open, check, looks, reads, kpi, dlg, calm }));
  // a few pages at a time: all at once would starve a small machine. A step that cannot be taken at all (a button that is not
  // there) is a failure of its own, and the rest still run
  await Promise.all(Array.from({ length: 6 }, async () => { while (jobs.length) try { await jobs.shift()(); } catch (e) { check(false, 'a step could not be taken', e.message.split('\n').slice(0, 3).join(' ')); } }));
  return { bad, good };
}

/* The five boards on five pages. The page for a board must be what Ctrl+P would print of it: the same words, read out of the two PDFs, and in print
   the same picture. Twice: the decade as it opens, and with everything chosen that can be. window.print is a stand-in: no printer is asked */
const ASKED = () => { window.__asked = 0; window.print = () => { window.__asked++; }; }, PAGE = '0 0 1170 675.12';
const unlike = (a, b) => { const p = PNG.sync.read(a), q = PNG.sync.read(b); let n = 0; for (let i = 0; i < 1560 * 898 * 4; i += 4) if ([0, 1, 2].some(c => Math.abs(p.data[i + c] - q.data[i + c]) > 8)) n++; return n; };
/* the page as the reader has it: the board on screen with its frame, what has the focus, the address, how far it is scrolled */
const STANDING = () => {
  const own = document.body.cloneNode(true); own.querySelectorAll('.board').forEach(s => { if (s.id !== 'b' + document.body.dataset.b) s.remove(); }); [own, ...own.querySelectorAll('[style=""]')].forEach(n => n.getAttribute('style') || n.removeAttribute('style'));
  return [own.outerHTML, document.activeElement.id, location.hash, scrollX, scrollY, document.documentElement.className, document.querySelectorAll('.sheets,article').length];
};
const PAPER = ({ open, check, kpi }) => [
  ['the decade', 1, [1366, 768], async () => {}],
  ['everything chosen', 2, [1560, 900], async (p, to) => {
    await p.locator('.kind button[data-v="m"]').click(); await p.locator('.yrs button[data-v="2019"]').click(); await p.locator('.yrs button[data-v="2025"]').click();
    await to(2); await p.locator('.lens button[data-v="x"]').click(); await to(3); await p.locator('#read button[data-v="npo"]').click(); await to(4); await p.locator('.age button[data-v="1"]').click(); await to(5); await p.locator('#lens rect[fill="transparent"]').nth(4).click();
  }],
].map(([name, n, view, choose]) => async () => {
  const { p, done } = await open(n, view, { before: [ASKED] }), to = i => p.locator('nav button').nth(i - 1).click(), who = `the five boards on paper, ${name}`, exact = view[0] === 1560, paper = f => p.emulateMedia({ media: 'print' }).then(f).then(async x => (await p.emulateMedia({ media: null }), x));
  await choose(p, to); const own = [], heads = [];
  for (const i of [1, 2, 3, 4, 5]) { await to(i); await p.mouse.move(700, 4); heads.push(await p.locator('h1').textContent() + ' ' + await kpi(p)); own.push({ pdf: pagesOf(await p.pdf({ preferCSSPageSize: true })), png: exact && await paper(() => p.screenshot({ animations: 'disabled' })) }); }
  check(own.every(o => o.pdf.length === 1 && o.pdf[0].size === PAGE), `${who}: Ctrl+P prints the board on screen, on one page`, own.map(o => o.pdf.length + ' of ' + o.pdf[0].size).join(' | '));
  await to(n); if (n === 2) await p.locator('#flow rect.hit').first().click();
  await p.locator('#print').focus(); const was = await p.evaluate(STANDING); await p.locator('#print').click(); const got = await p.evaluate(() => [window.__asked, document.querySelectorAll('.sheets article').length, document.querySelector('.sheets').getClientRects().length].join()); check(got === '1,5,0', `${who}: five copies are made, unseen on the screen, and the printer is asked once`, got);
  const said = await p.evaluate(() => [...document.querySelectorAll('.sheets article')].map(a => a.querySelector('h1').textContent + ' ' + [...a.querySelectorAll('.kpi b')].map(b => b.textContent).join())); check(said.join('|') === heads.join('|'), `${who}: each with its own headline and numbers`, said.join(' | '));
  if (exact) {
    // each alone, at the top of the page: further down, the edges of the curves fall otherwise on the pixels
    const pics = await paper(async () => { const a = []; for (let i = 0; i < 5; i++) { await p.evaluate(i => document.querySelectorAll('.sheets article').forEach((n, j) => { n.style.display = j === i ? '' : 'none'; }), i); a.push(await p.screenshot({ animations: 'disabled' })); } return a; }), off = pics.map((x, i) => [i + 1, unlike(x, own[i].png)]).filter(x => x[1]);
    check(!off.length, `${who}: each page is drawn as Ctrl+P draws its board`, off.map(([i, k]) => `${k} px of page ${i}`).join(' | ')); if (off.length) off.forEach(([i]) => { writeFileSync(join(OUT, `paper-${i}.png`), pics[i - 1]); writeFileSync(join(OUT, `paper-${i}-own.png`), own[i - 1].png); });
  }
  const shown = await paper(() => p.evaluate(() => [...document.querySelectorAll('.print')].filter(b => getComputedStyle(b).visibility !== 'hidden').length + ',' + getComputedStyle(document.documentElement).backgroundColor)); check(shown === '0,rgba(0, 0, 0, 0)', `${who}: the button is not printed, and nothing lies behind the pages`, shown);
  // pressed again, for the PDF: that medium, when it is put on the screen as above, takes the focus from the button that it hides
  await p.keyboard.press('Shift'); await p.locator('#print').focus(); await p.locator('#print').click(); const five = pagesOf(await p.pdf({ preferCSSPageSize: true })), wrong = own.map((o, i) => five[i]?.size === PAGE && five[i].words === o.pdf[0].words && o.pdf[0].words.length > 800 ? 0 : i + 1).filter(Boolean);
  check(five.length === 5 && !wrong.length, `${who}: five pages, each with the words of its own board, from the headline to the footer`, `${five.length} pages; other words on ${wrong.join()}`);
  const now = await p.evaluate(STANDING); check(now.join('\n') === was.join('\n'), `${who}: and then the page stands as it was`, now.map((x, i) => x === was[i] ? '' : i ? `${was[i]} -> ${x}` : 'the board').filter(Boolean).join(' | '));
  const one = pagesOf(await p.pdf({ preferCSSPageSize: true })); check(one.length === 1 && one[0].words === own[n - 1].pdf[0].words, `${who}: and Ctrl+P prints one page again`, one.length); await done(who);
});

/* Ctrl+P from a window that has the column: the paper is that of the stage, by its words in the PDF and by the size every drawing was made for (words alone
   do not see a clock drawn small), and then the reader has the page as it was. Printed while the years play, nothing is caught fading in */
const DRAWN = () => [...document.querySelectorAll(`#b${document.body.dataset.b} svg`)].map(s => { const r = s.getBoundingClientRect(), q = document.body.getBoundingClientRect(); return [s.id, s.getAttribute('viewBox'), ...[r.x - q.x, r.y - q.y, r.width, r.height].map(Math.round)].join(' '); }).join(' | ');
const NARROW = ({ open, check, calm }) => [
  ...[1, 2, 3, 4, 5].map(n => async () => {
    const paper = async p => { await p.emulateMedia({ media: 'print' }); await calm(p); const d = await p.evaluate(DRAWN); await p.emulateMedia({ media: null }); await calm(p); return d; }, take = async view => {
      const { p, done } = await open(n, view); if (n < 4) await p.selectOption('#topic', 'n'); await p.locator(n === 1 || n === 3 ? '#play' : `nav button:nth-child(${n})`).focus(); await p.evaluate(() => scrollTo(0, 300)); await calm(p);
      const was = await p.evaluate(STANDING), pdf = pagesOf(await p.pdf({ preferCSSPageSize: true })), now = (await calm(p), await p.evaluate(STANDING)), drawn = await paper(p); await done(`board ${n} printed from ${view.join('x')}`); return { pdf, drawn, moved: now.map((x, i) => x === was[i] ? '' : i ? `${was[i]} -> ${x}` : 'the board').filter(Boolean).join(' | ') };
    }, want = await take([1560, 900]);
    for (const view of [[1000, 700], [390, 664]]) { const is = await take(view), who = `board ${n} printed from a window of ${view.join('x')}`;
      check(is.pdf.length === 1 && is.pdf[0].size === PAGE && is.pdf[0].words === want.pdf[0].words && is.pdf[0].words.length > 800, `${who}: one page, with the words of the stage`, `${is.pdf.length} of ${is.pdf[0].size}, ${is.pdf[0].words.length} letters, not ${want.pdf[0].words.length}`);
      check(is.drawn === want.drawn, `${who}: every drawing made for the stage`, `${is.drawn}, not ${want.drawn}`); check(!is.moved, `${who}: and then the page stands as it was`, is.moved); }
  }),
  async () => {
    const { p, done } = await open(1, [1000, 700], { motion: 'no-preference', fake: true }); await p.locator('#play').click(); await p.clock.runFor(4000); await p.emulateMedia({ media: 'print' });
    const is = await p.evaluate(() => [document.querySelectorAll('#clock .ring').length, document.getAnimations().filter(a => a.effect.target.matches('.ring')).length].join()); check(is === '12,0', 'printed while the years play: the new ring stands whole on the paper', is); await done('a narrow window printed while the years play');
  },
];

/* what a reader does on the laptop stage; compare.mjs watched these against v1 before it left npm test */
const LAPTOP = [1366, 768];
const ACTS = ({ browser, open, check, looks, reads, kpi, dlg, calm }) => [
  async () => {
    const { p, done } = await open(1, LAPTOP), list = () => p.locator('#list').click();
    await list(); check(await dlg(p) === 242, 'the dialog opens with the 242 events', await dlg(p));
    await p.locator('#dx').click(); check(await dlg(p) === 0, 'its button closes it');
    await list(); await p.keyboard.press('ArrowLeft'); check(/#1$/.test(p.url()), 'the arrows do not change the board behind it', p.url());
    await p.keyboard.press('Escape'); check(await dlg(p) === 0, 'Escape closes it');
    await list(); await p.mouse.click(1340, 400); check(await dlg(p) === 0, 'and so does a click beside it'); await done('the dialog');
  },
  async () => {
    // what sifts the window: typed by hand and pressed; both start afresh at each opening; Escape in the field closes the window, the arrows in it stay in it
    const { p, done } = await open(1, LAPTOP), D = load(), see = () => p.evaluate(LISTED), q = p.locator('#dq'), m = p.locator('#dm'), fresh = async who => { const s = await see(), wrong = mislisted(D, D.ev, s); check(!wrong.length && s.field === '' && !s.on, `${who}: every event is there, the field is empty and the button is up`, wrong[0] || JSON.stringify([s.field, s.on])); };
    await p.locator('#list').click(); await fresh('the window at its opening'); check(await p.evaluate(() => document.activeElement.id) === 'dx', 'the window opens on its closing button, not in the field', await p.evaluate(() => document.activeElement.id));
    await q.click(); await p.keyboard.type('ايتام'); await p.keyboard.press('ArrowLeft'); let s = await see(); check(!mislisted(D, D.ev, s, 'ايتام').length && /#1$/.test(p.url()), 'a word typed by hand leaves its events alone', mislisted(D, D.ev, s, 'ايتام').join(' | ') || p.url());
    await m.click(); s = await see(); check(s.on && !mislisted(D, D.ev, s, 'ايتام', true).length, 'and the button keeps the turning points among them', mislisted(D, D.ev, s, 'ايتام', true).join(' | ')); await m.click(); s = await see(); check(!s.on && !mislisted(D, D.ev, s, 'ايتام').length, 'pressed again it brings the others back');
    await m.click(); await q.click(); await p.keyboard.press('Escape'); check(await dlg(p) === 0, 'Escape in the field closes the window'); await p.locator('#list').click(); await fresh('opened again');
    await p.evaluate(() => { document.querySelector('#dlg').scrollTop = 900; }); await q.focus(); await p.keyboard.type('2'); check(await p.evaluate(() => document.querySelector('#dlg').scrollTop) === 0, 'a search is read from its first event'); await p.locator('#dx').click();
    // lists that need less: only turning points, none of them, one year, one event
    const small = async (who, ev, want) => { const s = await see(), wrong = mislisted(D, ev, s), is = [s.points, Object.keys(s.years).length, s.field !== null].join(); check(!wrong.length && is === want, `${who}: ${want}`, `${is} ${wrong.slice(0, 2).join(' | ')}`); await p.locator('#dx').click(); };
    await p.locator('.kpi button').nth(1).click(); await p.locator('#list').click(); await small('a list of turning points has no button for them', D.ev.filter(e => e.m), ',11,true'); await p.locator('#clear').click();
    await p.locator('.yrs button[data-v="2020"]').click(); await p.locator('#list').click(); await small('a list of one year has no headings', D.ev.filter(e => e.y === 2020), `النقاط الفارقة (${D.ev.filter(e => e.y === 2020 && e.m).length}),0,true`); await p.locator('#clear').click();
    await p.locator('nav button').nth(2).click(); await p.locator('#map g[data-p="gz"] text').first().click(); await small('a list of one event has nothing to sift', D.ev.filter(e => e.p === 'gz'), ',0,false'); await done('what sifts the window');
  },
  async () => {
    // board 5, year by year: its card, and the button that opens the register's own events, whose title says which count they are of
    const { p, done } = await open(5, LAPTOP), D = load();
    for (const [i, { y }] of D.xl.entries()) {
      await p.locator('#lens rect[fill="transparent"]').nth(i).click(); await p.mouse.move(10, 10); await reads(p, 5, `board 5, ${y}`, { ...WANT[5], ...yearCard(D, y) }); await looks(p, `board 5, ${y}`);
      const ev = meets(D, y), b = p.locator('#yc .clr'); check(await b.textContent() === copy.MEET.button(ev.length) && await p.locator('#yc .ft .note').textContent() === copy.MEET.note, `board 5, ${y}: the button says of which count it is`, await b.textContent());
      await b.click(); const s = await p.evaluate(LISTED), wrong = mislisted(D, ev, s); check(!wrong.length && s.title.startsWith(`التقاء الإمارة بالوزارة في سجل القطاع، ${y}: `), `board 5, ${y}: and opens its ${ev.length} events`, `${s.title} ${wrong.slice(0, 2).join(' | ')}`); await p.keyboard.press('Escape');
      check(await p.evaluate(() => document.activeElement.matches('#yc .clr')), `board 5, ${y}: closed, the button has the focus again`);
    }
    await done('board 5, year by year');
  },
  async () => {
    const { p, done } = await open(2, LAPTOP);
    for (const v of ['x', 'r']) { await p.locator(`.lens button[data-v="${v}"]`).click(); await reads(p, 2, `board 2 by «${copy.LENS[v].n}»`, WANT.lens[v]); check((await p.locator('h1').innerHTML()) === copy.LENS[v].h, `board 2 by «${copy.LENS[v].n}»: its own headline`); await looks(p, `board 2 by «${copy.LENS[v].n}»`); }
    await done('the lenses');
  },
  ...['l', 'x', 'r'].map(v => async () => {
    // board 2 under each lens and every topic, lead, year, month and kind, and a topic with each of the others
    const { p, done } = await open(2, [1560, 900]), list = selections(load()); await p.evaluate(KIT); const wrong = misflow(load(), copy, v, list, await p.evaluate(FLOWS, [list, v, copy.LEAD]));
    check(list.length > 150 && !wrong.length, `board 2 by «${copy.LENS[v].n}» under ${list.length} selections: the figures of the data, no label on another or out of the drawing`, `${wrong.length}: ` + wrong.slice(0, 4).join(' | ')); await done(`board 2 by «${copy.LENS[v].n}» swept`);
  }),
  async () => {
    // board 3 under the same selections: the places, the bands and the caravan of the data, and no word of the map on another, on a disc or under the key
    const { p, done } = await open(3, [1560, 900]), list = selections(load()); await p.evaluate(KIT); const wrong = mismap(load(), copy, list, await p.evaluate(MAPS, [list, copy.LEAD]));
    check(list.length > 150 && !wrong.length, `board 3 under ${list.length} selections: the figures of the data, and every word of the map clear of the rest`, `${wrong.length}: ` + wrong.slice(0, 4).join(' | ')); await done('board 3 swept');
  },
  async () => {
    // its two other readings: under a filter the rate steps aside and the associations do not move
    const { p, done } = await open(3, [1560, 900]); await p.evaluate(KIT);
    for (const [r, name] of copy.READS.slice(1)) { const wrong = mismap(load(), copy, FEW, await p.evaluate(MAPS, [FEW, copy.LEAD, r]), r); check(!wrong.length, `board 3 read by «${name}» under ${FEW.length} selections`, wrong.slice(0, 4).join(' | ')); } await done('board 3, its readings');
  },
  async () => {
    // a reading is no filter: «clear» leaves it, the link leaves it out; a place opens its events in the first two and nothing in the third
    const { p, done } = await open(3, LAPTOP, { before: [CLIPBOARD, 'api'] }), read = v => p.locator(`#read button[data-v="${v}"]`), on = () => p.evaluate(() => [...document.querySelectorAll('#read [aria-pressed=true]')].map(n => n.dataset.v).join()), name = q => p.locator(`#map g[data-p="${q}"]`).getAttribute('aria-label');
    check(await on() === 'n' && await name('hj') === 'الحجرة 7 أحداث', 'board 3 opens on the named events', await on() + ' ' + await name('hj'));
    await read('pop').click(); check(await on() === 'pop' && await name('hj') === 'الحجرة 7 أحداث، 5.8 لكل 10 آلاف نسمة' && await name('ba') === 'رغدان بالباحة 7 أحداث، والمعدل لا يُحسب', 'the rate is in a place\'s name after its count, and Raghadan has none', await name('hj') + ' | ' + await name('ba'));
    check(await p.locator('#clear').isHidden() && await p.locator('#copy').isHidden() && await kpi(p) === REF[3], 'a reading selects nothing', await kpi(p));
    await p.locator('#map g[data-p="hj"]').focus(); check(await p.locator('#tip').textContent() === 'الحجرة7 أحداث، 5.8 لكل 10 آلاف نسمة (السكان 12,136، تعداد 2022).', 'its tooltip gives the count, the rate and the people', await p.locator('#tip').textContent());
    // the mouse over the disc, over one of its dots and back; then the events opened and closed by the mouse: nothing may be left hanging
    const spot = async q => { const r = await p.locator(q).first().boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; }, says = () => p.evaluate(() => { const t = document.querySelector('#tip'); return t.style.display === 'block' ? t.textContent : ''; }), rate = await p.locator('#tip').textContent(), word = await spot('#map g[data-p="hj"] text'), dot = await spot('#map g[data-p="hj"] circle:nth-of-type(3)');
    await p.mouse.move(10, 10); await p.mouse.move(...word); const first = await says(); await p.mouse.move(...dot); const event = await says(); await p.mouse.move(...word); check(first === rate && event && event !== rate && await says() === rate, 'the mouse back from a dot, the place says its rate again', [first, event, await says()].join(' | '));
    await p.mouse.click(...word); check(await dlg(p) === 7, 'and a press opens its events', await dlg(p)); await p.locator('#dx').click(); await p.mouse.move(10, 10); check(await says() === '', 'closed by the mouse, no tooltip is left', await says());
    for (const [q, what] of [[dot, 'a dot'], [await spot('#pm .c.f'), 'a year of a place']]) { await p.mouse.click(...q); await p.locator('#dx').click(); await p.mouse.move(10, 10); check(await says() === '', `nor after ${what}`, await says()); }
    await p.selectOption('#topic', 'g'); check(await name('hj') === 'الحجرة حدثان، محطة القافلة في 30/12' && await name('mk') === 'المخواة حدثان', 'under a filter the counts stand alone, a stop with its day', await name('hj')); await p.locator('#copy').click(); const link = await p.evaluate(() => __copied.join()); check(link.endsWith('#3:t=g'), 'the link leaves the reading out', link);
    await p.locator('#clear').click(); check(await on() === 'pop', '«clear» leaves the reading', await on());
    // the key's buttons stay under the pointer whatever their words
    const tops = []; for (const v of ['n', 'pop', 'npo', 'n']) { await read(v).click(); tops.push((await read('n').boundingBox()).y); } check(Math.max(...tops) - Math.min(...tops) < 1, 'the buttons of the key do not move when one is pressed', tops.join());
    const lead = () => p.locator('.head p').textContent(); check(await lead() === copy.B[2].p.replace(/<[^>]+>/g, ''), 'the lead speaks of the events', await lead());
    await read('npo').click(); check(await lead() === copy.NPO_LEAD, 'over the associations the lead says what the discs are', await lead());
    check(await name('ba') === 'الباحة، 48 جمعية في نوفمبر 2026. 5.30 لكل 10 آلاف نسمة (السكان 90,515، تعداد 2022).' && await p.locator('#map g[data-p="ba"]').getAttribute('role') === 'img', 'a place\'s associations are a named picture', await name('ba'));
    await p.locator('#map g[data-p="ba"]').click(); check(await dlg(p) === 0, 'which opens no events', await dlg(p)); await done('board 3, the readings by hand');
  },
  async () => {
    // the dot chart: a press on a group's name, or on one of its dots, opens its events, under a filter those that are left; an empty group opens nothing
    const { p, done } = await open(3, LAPTOP), D = load(), title = () => p.locator('#dt').textContent();
    for (const [i, [w, name]] of copy.GROUPS.entries()) {
      const v = WANT[3].who[name][1]; await p.locator('#wk button').nth(i).click(); check(await dlg(p) === v && (await title()).startsWith(name + ':'), `the group «${name}» opens its ${v} events`, `${await dlg(p)} ${await title()}`); await p.locator('#dx').click();
      await p.locator(`#wf [data-w="${w}"]`).last().click(); check(await dlg(p) === v, `and so does a dot of «${name}»`, await dlg(p)); await p.locator('#dx').click();
    }
    await p.locator('.yrs button[data-v="2016"]').click(); const few = spots(D, copy, { y: [2016, 2016] }), empty = copy.GROUPS.findIndex(g => !few.who[g[1]][1]), full = copy.GROUPS.findIndex(g => few.who[g[1]][1]);
    check(empty >= 0 && await p.locator('#wk button').nth(empty).isDisabled(), 'an empty group cannot be pressed'); await p.locator('#wk button').nth(full).click(); check(await dlg(p) === few.who[copy.GROUPS[full][1]][1], 'in 2016 a group opens the events of that year', await dlg(p)); await done('the dot chart');
  },
  async () => {
    // the years are years of events: play brings the key back to them. The caravan is joined in its own year, and not before
    const { p, done } = await open(3, LAPTOP, { fake: true }), on = () => p.evaluate(() => document.querySelector('#read [aria-pressed=true]').dataset.v), legs = () => p.locator('#map .way').count(), read = v => p.locator(`#read button[data-v="${v}"]`);
    await p.selectOption('#topic', 'g'); await read('npo').click(); await p.locator('#play').click(); check(await on() === 'n' && await legs() === 0, 'play goes back to the named events', await on());
    await p.clock.runFor(1100 * 6 + 50); const before = await legs(); await p.clock.runFor(1100); check(before === 0 && await legs() === 3, 'the caravan is joined when the years reach 2023', `${before}, then ${await legs()}`);
    await p.clock.runFor(1100 * 5); const is = await p.evaluate(READ), off = differ({ ...is, kpi: 0, places: 0 }, spots(load(), copy, { t: 'g' })); check(!off.length, 'played to their end, the map is that of its topic', off.join(' | '));
    await p.locator('#play').click(); await p.clock.runFor(1150); await read('pop').click(); const held = await kpi(p); await p.clock.runFor(1100 * 3); check(await on() === 'pop' && await kpi(p) === held, 'a reading chosen while they play holds them', await kpi(p)); await done('board 3, the readings and the years');
  },
  async () => {
    // the pin: the first press keeps a path lit and offers its events, the second opens them; it moves, follows the filters, and is let go
    const { p, done } = await open(2, [1560, 900]), ev = load().ev.filter(e => e.t), n = f => ev.filter(f).length, at = name => p.locator(`#flow [aria-label^="${name}"]`).first(), see = () => p.waitForTimeout(260).then(() => p.evaluate(PINNED)), click = name => at(name).dispatchEvent('click');
    const is = async (who, want) => { const s = await see(), got = Object.fromEntries(Object.keys(want).map(k => [k, s[k]])); check(JSON.stringify(got) === JSON.stringify(want) && !s.under.length, `the pin: ${who}`, `${JSON.stringify(got)}, not ${JSON.stringify(want)}; under the bar: ${s.under.slice(0, 3).join(', ')}`); };
    const bar = v => `اعرض الأحداث (${v}) | إلغاء التثبيت`, free = { bar: '', on: '', lit: 'all', dlg: 0 }, em = n(e => e.l === 'em'), c = n(e => e.t === 'c'), T = 'مركز التأهيل الشامل 47', E = 'الإمارة 119';
    await is('nothing is pinned at the opening', free);
    await at(E).click(); await is('a click on a group keeps its ribbons lit, and opens nothing', { bar: bar(em), name: `اعرض الأحداث (${em}): الإمارة`, on: 'الإمارة 119 حدثاً', lit: em + ',0', dlg: 0 }); await looks(p, 'board 2 with a pin');
    await at(T).hover(); check(await p.locator('#tip').isVisible(), 'the pin: another element still shows its tooltip'); await is('and does not change what is lit', { bar: bar(em), lit: em + ',0' });
    await p.mouse.move(700, 880); await is('nor does leaving it', { bar: bar(em), lit: em + ',0' });
    await at(E).click(); await is('a second click on the same one opens its events', { bar: bar(em), dlg: em });
    await p.keyboard.press('Escape'); await is('Escape closes them, and the pin stays', { bar: bar(em), lit: em + ',0', dlg: 0 });
    await p.locator('#pin .act').click(); await is('the bar opens the same events', { bar: bar(em), dlg: em }); await p.locator('#dx').click();
    await at(T).click(); await is('a click on another takes the pin', { bar: bar(c), on: 'مركز التأهيل الشامل 47 حدثاً', lit: `${c},${c}`, dlg: 0 });
    await p.keyboard.press('Escape'); await is('Escape lets it go', free);
    const rib = 'مركز التأهيل الشامل ← مركز التأهيل الشامل، 6', k = n(e => e.t === 'c' && e.l === 'ce' && e.m), out = n(e => e.t === 'c' && e.m);
    await click(rib); await is('a ribbon is lit as far as its outcome, and counts its own events', { bar: bar(k), lit: `${k},${out}` }); await click(rib); await is('and opens them', { dlg: k }); await p.locator('#dx').click();
    await p.locator('#pin .clr').click(); await is('the bar lets it go', free);
    await click(T); await p.locator('.yrs button[data-v="2026"]').click(); const y = n(e => e.t === 'c' && e.y === 2026); await is('a year is chosen: the pin stays, with that year\'s events', { bar: bar(y), lit: `${y},${y}` });
    await p.locator('.lens button[data-v="r"]').click(); await is('and under another lens', { bar: bar(y), lit: `${y},${y}` }); await p.setViewportSize({ width: 1366, height: 768 }); await calm(p); await is('and when the window changes', { bar: bar(y), lit: `${y},${y}` });
    await p.emulateMedia({ media: 'print' }); await is('in print the path stays lit and the bar is away', { bar: '', lit: `${y},${y}` }); await p.emulateMedia({ media: null });
    await p.locator('nav button').nth(2).click(); await p.keyboard.press('Escape'); await p.locator('nav button').nth(1).click(); await is('and when the reader comes back from another board', { bar: bar(y), lit: `${y},${y}` });
    await p.locator('#clear').click(); await is('«clear» brings the decade back, and the pin counts it', { bar: bar(c), lit: `${c},${c}` });
    await p.selectOption('#topic', 'n'); await is('its element is no longer drawn: it is let go', free);
    await p.locator('#clear').click(); await click('أطلقته الإمارة 20'); await p.locator('.lens button[data-v="l"]').click(); await is('and so is a group of another lens', free);
    await click(E); await p.setViewportSize({ width: 390, height: 844 }); await p.waitForSelector('.dock'); await calm(p); check(!(await see()).bar, 'the pin: the phone view has none'); await done('the pin');
  },
  async () => {
    // an empty selection leaves no figure of the one before it
    const { p, done } = await open(2, LAPTOP), D = load(), [t, y] = Object.keys(D.names).flatMap(t => Object.keys(WANT[1].months).length ? Array.from({ length: 11 }, (_, i) => [t, 2016 + i]) : []).find(([t, y]) => !D.ev.some(e => e.t === t && e.y === y));
    await p.selectOption('#topic', t); await p.locator(`.yrs button[data-v="${y}"]`).click(); const left = await p.evaluate(() => [document.querySelector('.kpi b').textContent, document.querySelectorAll('#rate button').length, document.querySelectorAll('#flow text').length].join()); check(left === '0,0,1', 'board 2 with no events left says so, and shows no figure', left);
    const list = () => p.evaluate(() => { const b = document.querySelector('#list'), s = getComputedStyle(b); return [b.disabled, s.cursor, s.opacity].join(); }), none = await list(); await p.locator('#clear').click(); check(none === 'true,default,0.55' && await list() === 'false,pointer,1', 'the button that lists the events is out of use while there are none', `${none}, then ${await list()}`); await done('board 2, empty');
  },
  async () => {
    // an empty cell of the heat map: its tooltip, and nothing else, by the mouse and by the keyboard
    const { p, done } = await open(1, LAPTOP), cell = p.locator('#heat button[aria-disabled=true]').first(), r = await cell.boundingBox(), says = () => p.evaluate(() => { const t = document.querySelector('#tip'); return t.style.display === 'block' ? t.textContent : ''; });
    await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); const over = await says(); await p.mouse.down(); await p.mouse.up(); check(/20\d\dلا أحداث$/.test(over) && await dlg(p) === 0, 'an empty cell of the heat map says that it has no events, and opens nothing', `${over} ${await dlg(p)}`);
    await p.mouse.move(5, 5); await p.locator('#topic').focus(); await cell.focus(); const by = await says(); await p.keyboard.press('Enter'); check(by === over && await dlg(p) === 0, 'and so by the keyboard', `${by} ${await dlg(p)}`); await done('an empty cell');
  },
  async () => {
    const { p, done } = await open(3, LAPTOP, { fake: true }); await p.locator('#play').click(); check((await kpi(p)).startsWith('8,'), 'board 3 plays from 2016', await kpi(p));
    await p.clock.runFor(1100 * 3 + 50); check((await kpi(p)).startsWith('55,'), 'board 3: a year with every step', await kpi(p));
    await p.clock.runFor(1100 * 9); await reads(p, 3, 'board 3 played to its end'); check(await p.locator('#play').textContent() === 'تشغيل السنوات', 'board 3: the button is itself again'); await done('board 3 played');
  },
  async () => {
    const { p, done } = await open(4, LAPTOP), start = () => p.locator('#ln .hd .tk span').first().textContent(), left = () => p.evaluate(() => [...document.querySelectorAll('#ln .tk')].slice(1).map(k => Math.round(k.getBoundingClientRect().right - k.querySelector('b').getBoundingClientRect().right)));
    await p.locator('.age button[data-v="1"]').click(); check(await start() === 'البداية' && new Set(await left()).size === 1, 'board 4 by age: every programme starts on one line', [...new Set(await left())].join());
    await reads(p, 4, 'board 4 by age'); await looks(p, 'board 4 by age');
    await p.locator('.age button[data-v="0"]').click(); check(await start() === '2016' && new Set(await left()).size > 5, 'board 4 by year: each from its own'); await done('board 4');
  },
  async () => {
    // the cells of the matrix and the points of the curve: every one opens its own events; the mouse leaves no tooltip hanging; a grey cell opens nothing
    const { p, done } = await open(4, LAPTOP), says = () => p.evaluate(() => { const t = document.querySelector('#tip'); return t.style.display === 'block' ? t.textContent : ''; }), away = () => p.mouse.move(10, 10);
    const wrong = misopened(load(), await p.evaluate(OPENS)); check(!wrong.length, 'board 4: the 45 cells and the 8 points open their own events, each event once', `${wrong.length}: ` + wrong.slice(0, 3).join(' | '));
    for (const [q, i, tip, n] of [['#co>button:not(.lb)', 20, 'فوج 2019، سنة 2020ظهر 4 من 8، 5 أحداث', 5], ['#surv rect[fill="transparent"]', 7, '69% بعد 7 سنوات9 من 13 ظهرت في هذا العمر أو بعده، أو في 2025 أو 2026. وظهر 6 منها في هذا العمر بعينه.', 74], ['#surv rect[fill="transparent"]', 0, '100% عند البداية13 من 13 ظهرت في هذا العمر أو بعده، أو في 2025 أو 2026.', 84]]) {
      const at = p.locator(q).nth(i); await away(); await at.hover(); check(await says() === tip, `board 4: a tooltip in full (${n} events)`, await says()); await at.click(); check(await dlg(p) === n && await says() === '', 'and a press opens them', `${await dlg(p)} ${await says()}`); await p.locator('#dx').click(); await away(); check(await says() === '', 'closed by the mouse, no tooltip is left', await says());
    }
    // the label of a point lies over its area, and does not take the press
    const mark = await p.locator('#surv text', { hasText: '9 من 13' }).boundingBox(); await p.mouse.click(mark.x + mark.width - 4, mark.y + mark.height / 2); check(await dlg(p) === 74, 'board 4: a press on the words of a point opens it too', await dlg(p)); await p.locator('#dx').click();
    const grey = p.locator('#co>div:not(.note)[style]'); check(await grey.count() === 18, 'board 4: the 18 years with no appearance are no buttons', await grey.count()); await grey.first().hover(); check(await says() === 'فوج 2017، سنة 2018ظهر 0 من 2', 'and say so', await says()); await grey.first().click(); check(await dlg(p) === 0, 'and open nothing', await dlg(p)); await done('board 4, the cells and the points');
  },
  async () => {
    const { p, done } = await open(1, LAPTOP), at = () => p.evaluate(() => location.hash + document.body.dataset.b);
    await p.keyboard.press('ArrowRight'); check(await at() === '#10', 'the right arrow stays on the first board', await at());
    for (const w of ['#21', '#32', '#43', '#54', '#54']) { await p.keyboard.press('ArrowLeft'); check(await at() === w, 'the left arrow goes on, as far as the last board', `${await at()}, not ${w}`); }
    await p.keyboard.press('ArrowRight'); check(await at() === '#43', 'and the right arrow comes back', await at()); await done('the arrows');
  },
  async () => {
    // the tab's icon is in the page itself, and is a picture that the browser can draw
    const { p, done } = await open(1, LAPTOP), is = await p.evaluate(() => { const l = document.querySelectorAll('link'), i = new Image(); i.src = l[0]?.href; return i.decode().then(() => [l.length, l[0].rel, l[0].href.slice(0, 19), i.naturalWidth > 0].join(), e => String(e)); }); check(is === '1,icon,data:image/svg+xml,,true', 'the tab has an icon of its own, and nothing is fetched for it', is); await done('the icon');
  },
  async () => {
    const { p, done } = await open(1, [1920, 1080]), cell = p.locator('#heat button.c').nth(70); await cell.hover();
    const t = await p.evaluate(() => { const r = document.querySelector('#tip').getBoundingClientRect(); return { on: r.width > 0, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, x: r.left + r.width / 2, top: r.top, foot: r.bottom, says: document.querySelector('#tip').textContent }; }), c = await cell.boundingBox(), mid = [c.x + c.width / 2, c.y + c.height / 2];
    check(t.on && t.in && Math.abs(t.x - mid[0]) < 40 && Math.min(Math.abs(t.foot - mid[1]), Math.abs(t.top - mid[1])) < 30 && /20\d\d/.test(t.says), 'the tooltip stands beside the pointer, inside the window', JSON.stringify(t)); await done('the tooltip');
  },
  async () => {
    // a window that grows out of the phone view: the dock's controls go back to their bar, in their order
    const { p, done } = await open(1, LAPTOP), order = () => p.evaluate(() => [...document.querySelector('.ctl').children].map(n => n.id || n.className.split(' ')[1]).join()), was = await order();
    await p.setViewportSize({ width: 390, height: 844 }); await p.waitForSelector('.dock'); await p.selectOption('#topic', 'n'); await p.setViewportSize({ width: 1366, height: 768 }); await p.waitForSelector('.dock', { state: 'detached' }); await calm(p);
    check(await order() === was, 'out of the phone view, the bar has its controls in their order', await order()); await looks(p, 'board 1 out of the phone view');
    await p.locator('#clear').click(); await reads(p, 1, 'board 1 out of the phone view'); await done('the window that grows');
  },
  async () => {
    // the width at which the stage gives way to the column: the scripts, the styles and all five boards agree on it, and neither side scrolls sideways
    const { p, done } = await open(1, [1023, 700]), see = () => p.evaluate(() => { const d = document.documentElement; return [d.classList.contains('fit') ? 'stage' : 'column', getComputedStyle(document.querySelector('nav')).display === 'grid' ? 'column' : 'stage', document.querySelectorAll('.dock').length, d.scrollWidth > innerWidth ? 'sideways' : '', d.scrollHeight > innerHeight ? 'down' : ''].join(); });
    for (const n of [1, 2, 3, 4, 5]) for (const [w, want] of [[1023, 'column,column,1,,down'], [1024, 'stage,stage,0,,']]) { await p.setViewportSize({ width: w, height: 700 }); await p.locator('nav button').nth(n - 1).click(); await p.waitForFunction(w => !!document.querySelector('.dock') === w < 1024, w); await calm(p); check(await see() === want, `board ${n} in a window ${w} px wide: the ${want.split(',')[0]}, by the scripts and the styles, and nothing to the side`, await see()); }
    await done('the width of the two views');
  },
  ...[1, 2, 3].map(n => async () => {
    // with a selection the bar holds more; nothing below it may be pushed out
    const { p, done } = await open(n, [1560, 900]); await p.selectOption('#topic', 'n'); await p.locator('.yrs button[data-v="2021"]').click(); await p.locator('.yrs button[data-v="2026"]').click(); await calm(p);
    const want = headline({ t: 'n', y: [2021, 2026] });
    check(await kpi(p) === want, `board ${n} with a topic and a period: its numbers`, `${await kpi(p)}, not ${want}`); await looks(p, `board ${n} with a topic and a period`); await done(`board ${n} with a selection`);
  }),
  async () => {
    const { p, done } = await open(1, LAPTOP), b = p.locator('.kpi button'), on = () => p.locator('.kpi button[aria-pressed=true]').count();
    for (const [i, k] of ['m', 'x', 'c'].entries()) { await b.nth(i + 1).click(); check(await kpi(p) === headline({ k }) && await b.nth(i + 1).getAttribute('aria-pressed') === 'true' && await on() === 1, `a headline number keeps its own events (${k})`, await kpi(p)); }
    await b.nth(3).click(); check(await kpi(p) === REF[1] && await b.nth(0).getAttribute('aria-pressed') === 'true', 'the same number again brings all of them back', await kpi(p));
    for (const [n, w] of [[2, 4], [3, 4], [4, 0], [5, 0]]) { await p.locator('nav button').nth(n - 1).click(); check(await b.count() === w, `board ${n}: ${w} of the headline numbers are buttons`, await b.count()); } await done('the headline numbers');
  },
  async () => {
    // the topics keep the decade's order whatever is chosen; the average month stands on the bars' scale, and is away while the years play
    const { p, done } = await open(1, LAPTOP, { fake: true }), want = topicOrder(load()).join(), same = async who => check((await p.evaluate(ORDER)).join() === want, `board 1 ${who}: the topics in the decade's order`, (await p.evaluate(ORDER)).join());
    await same('at the opening'); check(await p.evaluate(MEAN) === +(242 / 12 / 50).toFixed(3), 'the average month is 20.2 on the scale of the bars, where December is 50', await p.evaluate(MEAN));
    const tip = async () => { await p.locator('#clock [fill="transparent"]').nth(11).dispatchEvent('pointerenter', { pointerType: 'mouse' }); return p.locator('#tip').textContent(); };
    check(await tip() === 'ديسمبر50 حدثاً، منها 8 نقاط فارقة (16%). بقية الأشهر: 46 من 192 (24%). متوسط الشهر 20.2. ديسمبر 2026 غير مكتمل.', 'December says its share, the other months\' and that 2026 is not over', await tip());
    await p.locator('.yrs button[data-v="2020"]').click(); await same('in 2020'); check(await tip() === 'ديسمبر6 أحداث. بقية الأشهر: 4 من 19 (21%). متوسط الشهر 2.1.', 'in 2020 December gives its six events and no share', await tip());
    await p.locator('#clear').click(); await p.locator('#dleg button').nth(1).click(); await same('by the branch'); await p.locator('#clear').click();
    await p.locator('#play').click(); await p.clock.runFor(1100 * 2 + 50); await same('while the years play'); check(await p.evaluate(MEAN) === null, 'no average while the years play', await p.evaluate(MEAN));
    await p.clock.runFor(1100 * 11); check(await p.evaluate(MEAN) === +(242 / 12 / 50).toFixed(3), 'and it is back when they have played to their end', await p.evaluate(MEAN)); await done('the clock and the topics');
  },
  async () => {
    // the reading card under every topic, lead, year, month and kind, and a topic with each of the others
    const { p, done } = await open(1, [1560, 900]), list = selections(load()); await p.evaluate(KIT); const wrong = misread(load(), list, await p.evaluate(CARDS, [list, copy.LEAD]), true);
    check(list.length > 150 && !wrong.length, `the reading card under ${list.length} selections: the figures of the data, five lines at most, nothing cut off or pushed, and the words in the middle of the drawings`, `${wrong.length}: ` + wrong.slice(0, 4).join(' | ')); await done('the reading card');
  },
  async () => {
    // the window leads with the topic that is selected, by the topic list or by «the centre»; a topic with no figures of its own changes nothing
    const { p, done } = await open(1, LAPTOP), names = load().names, see = async first => { await p.locator('#official').click(); const off = misshown(await p.evaluate(WINDOW), first); await p.keyboard.press('ArrowLeft'); if (!/#1$/.test(p.url())) off.push('the arrows change the board behind it'); await p.keyboard.press('Escape'); return off.join(' | '); };
    for (const [t, first] of [['n', names.n], ['s', names.s], ['e', undefined]]) { await p.selectOption('#topic', t); const off = await see(first); check(!off, `the official figures with «${names[t]}» selected`, off); }
    await p.locator('#clear').click(); await p.locator('.kpi button').nth(3).click(); const off = await see(names.c); check(!off, 'the official figures with the centre\'s events alone', off);
    await p.locator('#official').click(); await p.mouse.click(1340, 400); check(!(await p.evaluate(WINDOW)).open, 'a click beside the window closes it'); await done('the official figures');
  },
  /* the link, made in a tab of its own: by the newer way, by the older one, and where neither works */
  ...['api', 'hand', 'none'].map(mode => async () => {
    const { p, done } = await open(1, LAPTOP, { before: [CLIPBOARD, mode] }), who = `the link (${mode})`, copy = p.locator('#copy');
    check(await copy.isHidden(), `${who}: nothing to copy while nothing is selected`);
    await p.locator('.kpi button').nth(3).click(); await p.locator('.yrs button[data-v="2021"]').click(); await p.locator('.yrs button[data-v="2026"]').click(); await copy.click();
    await p.waitForFunction(() => document.querySelector('#tip').style.display === 'block');
    const is = await p.evaluate(() => { const r = document.querySelector('#tip').getBoundingClientRect(); return { got: __copied.join(), says: document.querySelector('#tip').textContent, at: document.activeElement.id, left: document.querySelectorAll('textarea').length, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, hash: location.hash }; });
    check(is.got === (mode === 'none' ? '' : `${mode} ${p.url().split('#')[0]}#1:k=c,y=2021-2026`), `${who}: the page's address with the selection`, is.got);
    check(is.says === (mode === 'none' ? SAID.failed : SAID.done) && is.in, `${who}: the page says what happened, beside the button`, JSON.stringify(is));
    check(is.at === 'copy' && !is.left && is.hash === '#1', `${who}: the button keeps the focus, nothing is left behind, the address is the board's`, JSON.stringify(is)); await done(who);
  }),
  async () => {
    // in a frame, as on Google Sites: the published address, not the frame's own, by the older way first
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), p = await ctx.newPage(), html = readFileSync(file, 'utf8'); ctx.setDefaultTimeout(10000);
    await ctx.route('**/*', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: r.request().url().startsWith('https://site.test') ? '<!doctype html><body style="margin:0"><iframe style="border:0;width:100vw;height:100vh;display:block" src="https://embed.test/x"></iframe>' : html }));
    await p.addInitScript(CLIPBOARD, 'api'); await p.goto('https://site.test/'); const f = p.frameLocator('iframe'); await f.locator('.kpi button').nth(3).click(); await f.locator('#copy').click();
    const got = await f.locator('body').evaluate(() => __copied.join()); check(got === `hand ${PUBLISHED}#1:k=c`, 'the link in a frame: the published address, and nothing asked of the clipboard the frame is refused', got);
    // and there the printing is a link to the published page with the same selection, from every board
    const link = () => f.locator('#print').evaluate(a => [a.tagName, a.textContent, a.target, a.rel, a.href].join(' ')), says = h => `A ${copy.PRINT.open} _blank noopener ${PUBLISHED}${h}`; await f.locator('nav button').nth(4).click(); const five = await link();
    await f.locator('nav button').nth(1).click(); await f.locator('.lens button').nth(1).click(); const two = await link(); await f.locator('#clear').click(); await f.locator('nav button').nth(0).click(); const bare = await link(); await ctx.close();
    check(five === says('#5:k=c') && two === says('#2:k=c,lens=x') && bare === says('#1'), 'the printing in a frame: a link that opens the published page on the same selection', [five, two, bare].join(' | '));
    const { p: q, done } = await open(5, LAPTOP, { hash: '#5:k=c', before: [ASKED] }); check(await kpi(q) === REF[5], 'the address #5:k=c: board 5 has numbers of its own', await kpi(q)); await q.locator('#print').click();
    const all = await q.evaluate(() => [...document.querySelectorAll('.sheets article')].slice(0, 3).map(a => [...a.querySelectorAll('.kpi b')].map(b => b.textContent).join()).join(' ')); check(all === Array(3).fill(headline({ k: 'c' })).join(' '), 'and the first three boards are printed with its selection', all); await done('the printing in a frame');
  },
  async () => {
    // pressed while the years play: they hold, what stands there is printed, nothing is drawn while the copies wait, and a key takes them away
    const { p, done } = await open(3, LAPTOP, { fake: true, before: [ASKED] }), see = () => p.evaluate(() => [document.querySelector('.kpi b').textContent, document.querySelector('.sheets article:nth-child(3) .kpi b')?.textContent, document.querySelector('#play').textContent].join()), want = headline({ y: [2016, 2019] }).split(',')[0];
    await p.locator('#play').click(); await p.clock.runFor(1100 * 3 + 50); await p.locator('#print').click(); check(await see() === `${want},${want},تشغيل السنوات`, 'printed while the years play, they hold where they are', await see());
    await p.clock.runFor(3000); check(await see() === `${want},${want},تشغيل السنوات`, 'and nothing moves behind the printing', await see()); await p.keyboard.press('Shift'); check(!await p.locator('.sheets').count() && await p.evaluate(() => document.documentElement.className) === 'fit', 'where a browser does not say that it has printed, the next key takes the copies away'); await done('printed while the years play');
  },
  /* the link, opened: what it selects, and what the page passes over. The opening is allowed to play, and must not */
  ...[
    ['#1:k=c,y=2021-2026', 1, { k: 'c', y: [2021, 2026] }], ['#1:k=x,t=b,mo=12,l=em,y=2020-2025', 1, { k: 'x', t: 'b', mo: 12, l: 'em', y: [2020, 2025] }], ['#1%3Ak%3Dc%2Cy%3D2021-2026', 1, { k: 'c', y: [2021, 2026] }],
    ['#2:y=2023,lens=x', 2, { y: [2023, 2023] }, 'x'], ['#3:t=n', 3, { t: 'n' }], ['#1:k=m,y=2026-2021,t=zz', 1, { k: 'm' }],
    ['#1:y=2017,mo=5', 1, { y: [2017, 2017], mo: 5 }, 'l', '2 حدثان'], ['#1:t=s,y=2024', 1, { t: 's', y: [2024, 2024] }, 'l', '4 نقاط فارقة'], ['#1:y=2017-2025', 1, { y: [2017, 2025] }, 'l', '200 حدث'], ['#1:l=em,y=2016-2025', 1, { l: 'em', y: [2016, 2025] }, 'l', '101 حدث'],
    ['#1:k=iso,t=zz,mo=13,l=constructor,y=1999-2050,lens=x,toString=1,%', 1, null], ['#1:', 1, null], ['#:k=', 1, null],
  ].map(([hash, n, sel, lens = 'l', says]) => async () => {
    const { p, done } = await open(n, LAPTOP, { hash, motion: sel ? 'no-preference' : 'reduce', before: [CLIPBOARD, 'api'] }), who = `the address ${hash}`; if (sel) await p.waitForTimeout(700);
    check(await kpi(p) === headline(sel || {}), `${who}: the numbers of its selection`, `${await kpi(p)}, not ${headline(sel || {})}`);
    check(await p.evaluate(() => location.hash) === '#' + n && await p.locator('#copy').isVisible() === !!sel, `${who}: the address goes back to the board's, and only a selection can be copied`, await p.evaluate(() => location.hash));
    check(await p.locator(`.lens button[data-v="${lens}"]`).getAttribute('aria-pressed') === 'true', `${who}: board 2's reading is «${lens}»`);
    if (n === 1) { const is = await p.evaluate(MIDDLE), want = middle(load(), sel || {}); check(JSON.stringify(is) === JSON.stringify(want) && (!says || [is.clock, is.ring].includes(says)), `${who}: in the middle of the drawings «${says || want.clock}»`, JSON.stringify(is)); }
    if (sel) { await p.locator('#copy').click(); const got = await p.evaluate(() => __copied.join()), again = await open(n, LAPTOP, { hash: got.slice(got.indexOf('#')) }); check(await kpi(again.p) === await kpi(p) && await again.p.locator('.head p').innerHTML() === await p.locator('.head p').innerHTML(), `${who}: copied and opened again, the same selection`, got); await again.done(who + ' again'); }
    await done(who);
  }),
  async () => {
    // a link opened in a tab that has the page already: only the address changes, and the page follows, whatever the reader had chosen, opened or started
    const { p, done } = await open(1, LAPTOP), base = p.url().split('#')[0], go = async h => { await p.goto(base + h); await calm(p); }, at = p => p.evaluate(() => location.hash + ' board ' + (+document.body.dataset.b + 1)), is = async (who, n, sel, q = p) => check(await kpi(q) === headline(sel) && await at(q) === `#${n} board ${n}` && await dlg(q) === 0, `a link in an open tab, ${who}`, `${await kpi(q)} at ${await at(q)}, not ${headline(sel)} at #${n}`);
    const C = { k: 'c', y: [2021, 2026] }, LINK = '#1:k=c,y=2021-2026'; await go('#3'); await is('#3: the third board', 3, {}); await go(LINK); await is(LINK + ': the first, with its selection', 1, C); check((await kpi(p)).startsWith('30,'), 'and that is 30 events', await kpi(p));
    await p.selectOption('#topic', 'n'); await go('#2'); await is('#2 after a topic was chosen: all the events', 2, {});
    await p.locator('.lens button[data-v="x"]').click(); await go('#3'); await p.locator('#read button[data-v="npo"]').click(); await go('#4'); await p.locator('.age button[data-v="1"]').click(); await go('#5'); await p.locator('#lens rect[fill="transparent"]').nth(4).click();
    await go('#3:t=n'); await is('#3:t=n over the associations: the events of its topic', 3, { t: 'n' }); const map = differ({ ...await p.evaluate(READ), kpi: 0, places: 0 }, spots(load(), copy, { t: 'n' })); check(!map.length, 'and the map shows them', map.join(' | '));
    for (const n of [2, 4, 5]) { await go('#' + n); await reads(p, n, `a link in an open tab, #${n}: as the page opens it`); }
    const ways = await p.evaluate(() => [...document.querySelectorAll('.lens,#read,.age')].map(s => s.querySelector('[aria-pressed=true]').dataset.v).join()); check(ways === 'l,0,n', 'and each board has its first way of reading again', ways);
    await go('#2'); await p.locator('#flow [role=button]').first().click(); const lit = () => p.evaluate(() => [!document.querySelector('#pin').hidden, document.querySelector('#flow').matches('.on')].join()), held = await lit(); await go('#2:y=2020-2026'); await is('#2:y=2020-2026 over a pinned path', 2, { y: [2020, 2026] }); check(held === 'true,true' && await lit() === 'false,false', 'and the path that was pinned is let go', `${held}, then ${await lit()}`);
    await go('#1'); await p.locator('#list').click(); await go('#3:t=n'); await is('#3:t=n over the open window: it is closed', 3, { t: 'n' });
    await go(LINK); await p.goBack(); await calm(p); await is('Back from it: the board that was there', 3, {}); await p.goForward(); await calm(p); await is('Forward: its board, and all the events', 1, {}); await done('a link in an open tab');
    // the clock of this page stands still between the steps, and with it its frames
    const { p: q, done: over } = await open(1, LAPTOP, { fake: true }); await q.locator('#play').click(); await q.clock.runFor(1100 * 2 + 50); await q.goto(base + LINK); await q.clock.runFor(50); await is('while the years play: they stop', 1, C, q); await q.clock.runFor(1100 * 4); await is('and do not go on', 1, C, q); await over('a link while the years play');
  },
  async () => {
    // the years played to their end over a chosen topic: it is still chosen, and the bar must say so again
    const { p, done } = await open(1, LAPTOP, { fake: true }), bar = () => p.evaluate(() => ['#clear', '#copy'].map(q => document.querySelector(q).hidden).join() + (document.querySelector('.head p').textContent.includes('لاختيارك') ? ',said' : ''));
    await p.selectOption('#topic', 'n'); check(await bar() === 'false,false,said', 'a chosen topic is announced, with «clear» and «copy the link»', await bar());
    await p.locator('#play').click(); await p.clock.runFor(1150); check(await bar() === 'true,true', 'while the years play, nothing is', await bar());
    await p.clock.runFor(1100 * 11); check(await bar() === 'false,false,said' && await kpi(p) === headline({ t: 'n' }), 'played to their end, the topic is announced again', await bar() + ' ' + await kpi(p)); await done('a topic played to its end');
  },
];

/* one fault per rule, planted in the built page: [name, board, what is planted, the message that must name it] */
const css = s => h => h.replace('</body>', () => `<style>${s}</style></body>`), once = (h, a, b) => { if (!h.includes(a)) throw new Error('self-test: nothing to change at ' + a); return h.replace(a, () => b); };
/* the same by a pattern, where the built page has short names of its own: they change with every build, and may hold a $, which \w does not match */
const swap = (h, pattern, to) => { const re = new RegExp(pattern.source.replace(/\[\\w\$\]|\\w/g, '[\\w$]')); if (!re.test(h)) throw new Error('self-test: nothing to change at ' + re); return h.replace(re, to); };
const FAULTS = [
  ['a turning point lost from the data', 1, h => once(h, '"m":1', '"m":0'), 'the figures of the approved list'],
  ['the small text made smaller', 3, css('html.fit{--s:11px}'), 'no text under 12px on the stage'],
  ['a card that grows and squeezes its neighbour', 1, css('#ins li{padding-block:2.6rem}'), 'nothing is cut off by its card'],
  ['chart labels grown into each other', 5, css('#lens text{font-size:72px}'), 'no chart label sits on another'],
  ['a stage wider than itself', 2, css('html.fit .foot{width:1700px}'), 'nothing scrolls'],
  ['a pressed button in the old teal', 2, css('.seg button[aria-pressed=true]{background:var(--teal)!important;color:#FFF!important}'), 'every pressed button can be read'],
  ['an official figure without its source', 1, css('#ctx li:nth-child(2) .src{display:none}'), 'every official figure with its period and source'],
  ['a reading of six lines', 1, h => once(h, 'منذ 2019.', 'منذ 2019 في قطاع التنمية بالمنطقة كلها، بحسب السجل المعتمد.'), 'the reading card in five lines at most'],
  ['one form of the word for one event and for two', 1, h => swap(h, /===2\?([\w$]+):([\w$]+)\}/, '===2?$2:$2}'), 'in the middle of the clock'],
  ['an empty cell that looks like a button', 1, css('button[aria-disabled=true]{cursor:pointer!important}'), 'empty cells of the heat map'],
  ['bars of one thickness for all', 2, css('.bar{height:.8rem!important}'), 'a bar as thick as its group is large'],
  ['a group whose name leaves its count out', 2, h => swap(h, /(`\$\{\w+\.o\[\w+\]\})، \$\{\w+\} من \$\{\w+\.length\}`/, '$1`'), 'name says the number it shows'],
  ['a lead moved to another body', 2, h => once(h, '"l":"em"', '"l":"ot"'), 'the figures of the approved list'],
  ['a place moved over the lip of the Sarat', 3, h => once(h, '19.7833', '19.9033'), 'every place inside its own band'],
  ['a stop of the caravan that no longer names its place', 3, h => once(h, 'قافلة نماء الباحة تصل محطتها الرابعة', 'القافلة تصل محطتها الرابعة'), 'the caravan joins its named stops'],
  ['a leg of the caravan through a name', 3, h => once(h, '[.4,-.01,.47,-.08]', '[.33,-.25,.67,-.25]'), 'leg 2 of the caravan through'],
  ['a leg that starts at another stop', 3, h => swap(h, /(\w+)\((\w+)\((\w+)\[\w+\]\.p\)\)/, '$1($2($3[0].p))'), 'legs: the page reads'],
  ['the names of two bands exchanged', 3, h => once(once(h, '[[-30,-26],', '[[28.5,10],'), '[[28,10],', '[[-30,-26],'), 'every place inside its own band: the name'],
  ['discs of one size for all the associations', 3, h => swap(h, /\*\.33\*Math\.sqrt\(\w+\[\w+\]\.n26\)/, '*.33*4'), 'area: the page reads'],
  ['a governorate with other people than the census gives', 3, h => once(h, 'pop:12136', 'pop:21136'), 'read by «لكل 10 آلاف نسمة»'],
  ['an association too few', 3, h => once(h, 'n26:48', 'n26:47'), 'read by «الجمعيات الأهلية 2026»'],
  ['the words of the map grown into each other', 3, css('#map text{font-size:21px}'), 'words that meet'],
  ['a key that covers a place', 3, css('html.fit .rd{width:24rem}'), 'under the key'],
  ['two groups of one colour', 3, css('[data-w=c]{--k:var(--teal)}'), 'who «بلا اسم مكان، تخص مركز التأهيل»'],
  ['a long absence drawn as a whole line', 4, h => swap(h, /(\w+)>2\?"far"/, '$1>3?"far"'), 'links «'],
  ['the curve by its older definition alone', 4, h => swap(h, /\|\|\w+\.z>=2025/, ''), 'curve: the page reads'],
  ['an event of two programmes counted twice', 4, h => swap(h, /=>\[\.\.\.new Set\((\w+)\)\]/, '=>[...$1]'), 'cells «2019 2019»'],
  ['a word of the curve on its line', 4, h => swap(h, /-1\.15:1\.35/, '-1.15:0'), 'no word of the curve on its lines'],
  ['circles by their width, not by their area', 5, h => swap(h, /=>([\w$]+)\*Math\.sqrt\(([\w$]+)\/([\w$]+)\);/, '=>$1*($2/$3);'), 'discs: the page reads'],
  ['columns on a scale that is not their number', 5, h => swap(h, /(\w+)=>(\w+)\*\1\/(\w+)(?=,[\w$]+=Math\.min\()/, '$1=>$2*Math.sqrt($1/$3)'), 'columns: the page reads'],
  ['circles that rise above their columns', 5, h => swap(h, /-5\)\/\(2\*Math\.sqrt/, '-5)/(1*Math.sqrt'), 'loose: the page reads'],
  ['the bars of the classes all of one length', 5, css('.cl u{width:50%!important}'), 'classes «'],
  ['a button that counts every event of the year', 5, h => swap(h, /(\w+)\.y===(\w+)\.y&&\1\.x===1/, '$1.y===$2.y'), 'met: the page reads'],
  ['a search that minds the hamza', 1, h => once(h, '.replace(/[أإآ]/g,"ا")', ''), 'the window of events under'],
  ['a search that minds the hamza of the ya', 1, h => once(h, '/[ىئ]/g', '/ى/g'), '«جايزة» finds'],
  ['a search that minds the hamza of the waw', 1, h => once(h, '.replace(/ؤ/g,"و")', ''), '«موسسة» finds'],
  ['a search that does not know the months', 1, h => swap(h, /\+" "\+\w+\[\w+\.mo-1\]/, ''), '«ديسمبر» finds'],
  ['an official source taken for another', 1, h => once(h, '"SPAregions","واس"', '"واس"'), 'the window of events under'],
  ['a year without its heading', 1, css('#dl h3:nth-of-type(4){display:none}'), 'the window of events under'],
  ['a printed map cut by the clip of the hidden page', 0, h => swap(h, /(\w+)\.id\+"-"\+\w+/, '$1.id'), 'px of page 3'],
  ['a pin on the printed page', 0, h => swap(h, /(=(\w+);)\2="";(try\{\w+\(\)\}finally)/, '$1$3'), 'px of page 2'],
  ['five boards that share the page of one', 0, css('.sheets article{break-after:auto!important;height:440px!important}'), 'five pages, each with the words'],
  ['a selection that the printing leaves behind', 0, h => swap(h, /finally\{(\w+)\(\w+\)\}/, 'finally{$1(0)}'), 'the page stands as it was'],
  ['a button on the paper', 0, css('@media print{.print{visibility:visible!important}}'), 'the button is not printed'],
  ['a picture asked from outside', 4, h => h.replace('</body>', '<img alt="" src="https://example.invalid/x.png"></body>'), 'no console errors or outside requests'],
];

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chromium', args: ARGS });
let failed = false;
if (args.includes('--self-test')) {
  const src = readFileSync(file, 'utf8'), one = { views: [[1560, 900]], acts: false, shots: false };
  const clean = await suite(browser, href(file), one); failed = clean.bad.length > 0;
  console.log(`${failed ? 'FAIL' : 'ok  '}  the page as built passes${failed ? ': ' + clean.bad.join(' | ') : ''}`);
  await Promise.all(FAULTS.map(async ([name, board, plant, says], i) => {
    const f = join(ROOT, '.verify', `fault-${i + 1}.html`); writeFileSync(f, plant(src));
    const { bad } = await suite(browser, href(f), { ...one, boards: [board] }), hit = bad.find(b => b.includes(says)); if (!hit) failed = true;
    console.log(`${hit ? 'ok  ' : 'FAIL'}  ${name}: ${hit ? 'caught by «' + hit.slice(0, 150) + '»' : `not caught by «${says}»; it said ${bad.join(' | ') || 'nothing'}`}`);
  }));
  console.log(`\n${failed ? 'FAIL' : 'PASS'}: ${FAULTS.length} planted faults.`);
} else {
  if (!/^https?:/.test(file) && !existsSync(file)) { console.error(`no ${file}: run npm run build first`); process.exit(2); }
  const { bad, good } = await suite(browser, href(file)); failed = bad.length > 0;
  bad.forEach(b => console.log('FAIL  ' + b));
  console.log(`\n${failed ? 'FAIL' : 'PASS'}: the laptop stage and print, ${good} checks passed, ${bad.length} failed.`);
}
await browser.close();
process.exit(failed ? 1 : 0);
