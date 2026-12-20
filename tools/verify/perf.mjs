// Render time per board, base against new: the median of 25 synchronous re-renders (a click on the board's
// nav button), at 1366x768. A measurement, not a gate.
//   node tools/verify/perf.mjs [--base FILE] [--new FILE]
import { join } from 'node:path';
import { chromium } from 'playwright';
import { ROOT } from '../build.mjs';
import { baseline } from './compare.mjs';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const files = { base: opt('base', null) || baseline(), new: opt('new', join(ROOT, 'dist', 'index.html')) };
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chromium' });
const out = {};
for (const [name, file] of Object.entries(files)) {
  const p = await (await browser.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(() => document.querySelector('.kpi')?.childElementCount > 0);
  out[name] = await p.evaluate(() => [0, 1, 2, 3, 4].map(i => {
    const b = document.querySelectorAll('nav button')[i], t = [];
    for (let n = 0; n < 25; n++) { const t0 = performance.now(); b.click(); document.body.offsetHeight; t.push(performance.now() - t0); }
    return t.sort((a, c) => a - c)[12];
  }));
  await p.context().close();
}
await browser.close();
console.log('board   base ms   new ms');
out.base.forEach((v, i) => console.log(`  ${i + 1}     ${v.toFixed(1).padStart(6)}   ${out.new[i].toFixed(1).padStart(6)}`));
