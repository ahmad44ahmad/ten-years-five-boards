// What the new build adds for the keyboard, which v1 cannot be compared with: Tab reaches a chart's targets, the
// tooltip shows on focus, Enter opens the evidence dialog with the right events, Escape closes it and gives focus
// back, Escape dismisses a tooltip, every Tab stop of every board has a name. Run on dist/index.html.
//   node tools/verify/keyboard.mjs [--new FILE]
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { ROOT } from '../build.mjs';
import { ARGS } from './compare.mjs';
import { CLIPBOARD, PINNED, REF, SAID } from './figures.mjs';

const args = process.argv.slice(2), i = args.indexOf('--new');
const file = i < 0 ? join(ROOT, 'dist', 'index.html') : args[i + 1];
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chromium', args: ARGS });
const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })).newPage();
await page.addInitScript(CLIPBOARD, 'hand');
const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text()));
let bad = 0;
const check = (ok, what) => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}`); };
/* a fresh load: going from #1 to #2 on the same file is only a hash change, which the page follows without loading anything */
const ready = async n => { await page.goto('about:blank'); await page.goto(pathToFileURL(file).href + '#' + n); await page.waitForFunction(() => document.querySelector('.kpi')?.childElementCount > 0); };
const focused = () => page.evaluate(() => { const a = document.activeElement; return { id: a.closest('svg')?.id || a.id, label: a.getAttribute('aria-label'), role: a.getAttribute('role'), outline: getComputedStyle(a).outlineStyle }; });
const tipShown = () => page.evaluate(() => document.querySelector('#tip').style.display === 'block');
/* press Tab until focus lands on a target inside the svg with this id and this role; false after 600 presses */
const tabTo = async (id, role) => { for (let n = 0; n < 600; n++) { await page.keyboard.press('Tab'); const f = await focused(); if (f.id === id && f.role === role) return true; } return false; };
/* walk the board's whole Tab order once, from the top until focus comes back to the first stop: every stop has a name */
const walk = async () => {
  const name = () => page.evaluate(() => { const a = document.activeElement; return [a.getAttribute('aria-label') || a.textContent.trim() || (a.labels?.[0]?.textContent.trim() ?? ''), a.outerHTML.slice(0, 90)]; });
  await page.keyboard.press('Tab'); const first = await page.evaluate(() => (window.__first = document.activeElement, 1));
  let stops = 0, unnamed = [];
  for (; stops < 3000; stops++) { const [n, html] = await name(); if (!n) unnamed.push(html); await page.keyboard.press('Tab'); if (await page.evaluate(() => document.activeElement === window.__first)) break; }
  return { stops: stops + 1, unnamed, closed: stops < 3000 && first };
};

await ready(1);
check(await page.evaluate(() => [...document.querySelectorAll('nav button')].every((b, i) => b.getAttribute('aria-controls') === 'b' + i && document.getElementById('b' + i))), 'each board button names the board it controls');
check(await page.evaluate(() => [...document.querySelectorAll('section.board')].every(s => s.getAttribute('aria-label'))), 'each board section has a name');
for (const n of [1, 2, 3, 4, 5]) { await ready(n); check(await page.evaluate(() => document.body.dataset.b) === String(n - 1), `board ${n} is the one on screen`); const w = await walk(); check(w.closed && w.unnamed.length === 0, `board ${n}: all ${w.stops} Tab stops have a name` + (w.unnamed.length ? `; ${w.unnamed.length} have none, the first ${w.unnamed[0]}` : '') + (w.closed ? '' : '; the Tab order did not close')); }

await ready(1);
check(await tabTo('clock', 'button'), 'board 1: Tab reaches a year-clock cell that holds events');
const cell = await focused();
check(cell.role === 'button' && /\d{4}، /.test(cell.label || ''), `board 1: a clock cell is a named button («${cell.label}»)`);
check(cell.outline !== 'none', 'board 1: the focused cell draws the focus outline');
check(await tipShown(), 'board 1: its tooltip shows on focus');
await page.keyboard.press('Escape');
check(!(await tipShown()), 'Escape dismisses the tooltip');
const want = +cell.label.match(/، (\d+|حدث واحد|حدثان)/)[1].replace('حدث واحد', '1').replace('حدثان', '2');
await page.keyboard.press('Enter');
check(await page.evaluate(() => document.querySelector('#dlg').open), 'board 1: Enter opens the evidence dialog');
check(await page.evaluate(() => document.querySelectorAll('#dlg li').length) === want, `board 1: the dialog lists the cell's ${want} events`);
await page.keyboard.press('Escape');
check(!(await page.evaluate(() => document.querySelector('#dlg').open)), 'Escape closes the dialog');
check((await focused()).label === cell.label, 'closing the dialog gives focus back to the cell');

await ready(1);
const press = async (q, key) => { await page.locator(q).focus(); await page.keyboard.press(key); };
await press('.kpi button:nth-child(2)', 'Enter');
check(await page.evaluate(() => document.activeElement === document.querySelector('.kpi button:nth-child(2)') && document.activeElement.getAttribute('aria-pressed') === 'true' && document.querySelector('.kpi b').textContent === '54'), 'a headline number filters by Enter, and keeps the focus');
await press('#copy', 'Enter'); await page.waitForFunction(() => document.querySelector('#tip').style.display === 'block');
check(await page.evaluate(said => document.activeElement.id === 'copy' && document.querySelector('#tip').textContent === said && __copied[0].endsWith('#1:k=m'), SAID.done), '«copy the link» works by Enter in a frame too, says so in a status, and keeps the focus');
await press('.kpi button:nth-child(2)', ' ');
check(await page.evaluate(() => document.querySelector('.kpi b').textContent === '242' && document.querySelector('#copy').hidden), 'Space on the same number brings the decade back');

/* the printing: a stand-in for the printer, and the copies are nowhere on the way of Tab */
await page.evaluate(() => { window.__asked = 0; window.print = () => { window.__asked++; }; });
for (const key of ['Enter', ' ']) { await press('body #print', key); check(await page.evaluate(() => document.activeElement.id === 'print' && document.activeElement.textContent === 'طباعة اللوحات الخمس' && document.querySelectorAll('.sheets article').length === 5), `${key === ' ' ? 'Space' : key} prints the five boards, and the button keeps the focus`); }
check(await page.evaluate(() => window.__asked) === 2, 'the printer is asked once for each press'); await page.keyboard.press('Tab');
check(await page.evaluate(() => document.activeElement === document.querySelector('nav button') && !document.querySelector('.sheets')), 'Tab goes on from it to the boards, and the copies are gone');

await ready(1);
await press('#official', 'Enter');
check(await page.evaluate(() => document.querySelector('#ctx').open && document.querySelector('#ctx').contains(document.activeElement) && document.querySelectorAll('#ctx li').length > 0), 'the official figures open by Enter, and take the focus');
await page.keyboard.press('Escape');
check(await page.evaluate(() => !document.querySelector('#ctx').open && document.activeElement.id === 'official'), 'Escape closes them and gives the focus back to their button');

await ready(2);
check(await tabTo('flow', 'button'), 'board 2: Tab reaches the ribbons');
const rib = await focused();
check(rib.role === 'button' && !!rib.label, `board 2: a ribbon is a named button («${rib.label}»)`);
const pin = () => page.evaluate(PINNED), here = async () => (await focused()).label === rib.label;
await page.keyboard.press(' '); let s = await pin();
check(s.bar && s.on === rib.label && !s.dlg && await here(), 'board 2: Space pins it, opens nothing, and keeps the focus');
await page.keyboard.press('Enter'); s = await pin();
check(s.dlg > 0 && s.bar.includes(`(${s.dlg})`), `board 2: Enter on the pinned one opens its events (${s.dlg})`);
await page.keyboard.press('Escape'); s = await pin();
check(!s.dlg && s.bar && await here(), 'board 2: Escape closes them, gives the focus back, and leaves the pin');
await page.keyboard.press('Escape'); s = await pin();
check(!s.bar && !s.on && s.lit === 'all' && await here(), 'board 2: a second Escape lets it go');
await page.keyboard.press('Enter'); await press('#pin .act', 'Enter'); s = await pin();
check(s.dlg > 0 && s.name.length > s.bar.split(' | ')[0].length, `board 2: the bar's first button opens them too, and is called by what is pinned («${s.name}»)`);
await page.keyboard.press('Escape'); await page.keyboard.press('Tab'); await page.keyboard.press('Enter'); s = await pin();
check(!s.bar && !s.on && s.lit === 'all' && await here() && !(await tipShown()), 'board 2: its second one lets it go, and the focus goes back to the ribbon');
await page.keyboard.press('Enter'); await page.locator('#pin .clr').focus(); await page.keyboard.press('Escape'); s = await pin();
check(!s.bar && s.lit === 'all' && await here(), 'board 2: and so does Escape from the bar');

await ready(3);
const reading = () => page.evaluate(() => ({ on: document.querySelector('#read [aria-pressed=true]').textContent, here: document.activeElement === document.querySelector('#read [aria-pressed=true]'), group: document.querySelector('#read').getAttribute('aria-label'), kpi: [...document.querySelectorAll('.kpi b')].map(n => n.textContent).join() }));
for (const [i, key, name] of [[2, 'Enter', 'لكل 10 آلاف نسمة'], [3, ' ', 'الجمعيات الأهلية 2026']]) { await press(`#read button:nth-child(${i})`, key); const r = await reading(); check(r.on === name && r.here && !!r.group && r.kpi === REF[3], `board 3: «${name}» is read by ${key === ' ' ? 'Space' : key}, keeps the focus, and selects nothing`); }
await page.locator('#read button:nth-child(3)').focus(); await page.keyboard.press('Tab'); const spot = await focused();
check(spot.id === 'map' && spot.role === 'img' && /^\S.+، \d+ (جمعية|جمعيات) في نوفمبر 2026\. [\d.]+ لكل 10 آلاف نسمة/.test(spot.label || '') && await tipShown(), `board 3: the map comes after its key, and a place's associations are a named picture, its tooltip shown on focus («${spot.label}»)`);
await page.keyboard.press('Enter'); check(!(await page.evaluate(() => document.querySelector('#dlg').open)), 'board 3: Enter opens no events there');

const group = () => page.evaluate(() => { const b = document.activeElement; return { name: b.closest('#wk') ? b.getAttribute('aria-label') : '', open: document.querySelector('#dlg').open }; });
await press('#wk li:nth-child(2) button', 'Enter'); const its = await page.evaluate(() => document.querySelector('#dlg').open && document.querySelectorAll('#dl li').length); await page.keyboard.press('Escape'); const g = await group();
check(its === 94 && !g.open && g.name === 'بلا اسم مكان، تتصدرها الإمارة، 94 حدثاً (39%)', `board 3: a group of the dot chart opens its ${its} events by Enter, and has the focus back («${g.name}»)`);
await page.evaluate(() => { const s = document.querySelector('#topic'); s.value = 'g'; s.dispatchEvent(new Event('change')); }); check(!!(await group()).name, 'board 3: and keeps it when the selection changes');

await ready(4);
check(await tabTo('surv', 'button'), 'board 4: Tab reaches the curve');
const pt = await focused();
check(pt.role === 'button' && /%/.test(pt.label || ''), `board 4: a curve point is a named button («${pt.label}»)`);
check(await tipShown(), 'board 4: its tooltip shows on focus');
const listed = () => page.evaluate(() => document.querySelector('#dlg').open ? document.querySelectorAll('#dl li').length : 0);
for (const key of ['Enter', ' ']) { await page.keyboard.press(key); const v = await listed(); await page.keyboard.press('Escape'); check(v === 84 && !(await listed()) && (await focused()).label === pt.label, `board 4: ${key === ' ' ? 'Space' : key} opens the ${v} events of its programmes, and Escape gives the focus back`); }
await press('#co>button:nth-child(14)', 'Enter'); const its4 = await listed(); await page.keyboard.press('Escape'); const cell4 = await focused();
check(its4 === 3 && cell4.label === 'فوج 2016، سنة 2016، ظهر 2 من 2، 3 أحداث', `board 4: a cell of the matrix opens its ${its4} events by Enter, and has the focus back («${cell4.label}»)`);
await page.keyboard.press('Tab'); check(/^فوج 2016، سنة 2017، /.test((await focused()).label || '') && await tipShown(), 'board 4: Tab goes on to the next cell, with its tooltip');

await ready(1);
await press('#list', 'Enter'); await page.keyboard.press('Tab');
check(await page.evaluate(() => document.activeElement.id === 'dq' && document.activeElement.getAttribute('aria-label') === 'ابحث في الأحداث' && document.querySelector('#dc').getAttribute('role') === 'status'), 'the window of events: Tab goes from its closing button to the field, which has a name, and its line is a status');
await page.keyboard.type('ايتام'); await page.keyboard.press('Tab');
check(await page.evaluate(() => document.activeElement.id === 'dm'), 'the window of events: and then to the turning points');
const left = () => page.evaluate(() => [...document.querySelectorAll('#dl li')].filter(n => n.getClientRects().length).length), found = await left(); await page.keyboard.press(' '); const only = await left();
check(found > only && only > 0 && await page.evaluate(() => document.activeElement.id === 'dm' && document.activeElement.getAttribute('aria-pressed') === 'true'), `the window of events: Space leaves ${only} turning points of ${found} events, and keeps the focus`);
await page.keyboard.press('Escape'); check(await page.evaluate(() => !document.querySelector('#dlg').open && document.activeElement.id === 'list'), 'the window of events: Escape closes it and gives the focus back');

await ready(5);
check(await tabTo('lens', 'button'), 'board 5: Tab reaches the years'); await page.keyboard.press('Tab'); await page.keyboard.press('Enter'); const yr = await focused();
check(yr.id === 'lens' && yr.label === 'سنة 2017' && await page.evaluate(() => document.querySelector('#yc .yy').textContent === '2017'), `board 5: Enter chooses the year, and the focus stays on it («${yr.label}»)`);
await press('#yc .clr', 'Enter'); const its5 = await listed(); await page.keyboard.press('Escape');
check(its5 === 2 && await page.evaluate(() => document.activeElement.matches('#yc .clr')), `board 5: the card's button opens the register's ${its5} events of that year by Enter, and has the focus back`);

check(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
console.log(`\n${bad ? 'FAIL' : 'PASS'}: keyboard and names, ${bad} failed.`);
process.exit(bad ? 1 : 0);
