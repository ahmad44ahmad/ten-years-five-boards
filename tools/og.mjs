// Draws src/assets/og.jpg (1200x630), the picture WhatsApp and other apps show with the link: the ministry logo,
// the title and board 1's clock, taken from the built page itself. Rerun after a change to any of them:
//   npm run build && npm run og
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { ROOT } from './build.mjs';
import { ARGS } from './verify/compare.mjs';

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chromium', args: ARGS });
const page = await browser.newPage({ viewport: { width: 1560, height: 900 }, reducedMotion: 'reduce' });
await page.goto(pathToFileURL(join(ROOT, 'dist', 'index.html')).href + '#1');
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(1000);
await page.evaluate(() => {
  const clock = document.querySelector('#clock'), box = clock.getBBox();
  const card = document.createElement('div');
  card.innerHTML = `<style>
    #og{position:fixed;left:0;top:0;width:1200px;height:630px;z-index:99;background:var(--navy);color:#FFF;--ink:#FFF;--mut:var(--b20);
      --bg:var(--navy);--card:var(--navy2);--rule:var(--navy3);display:grid;grid-template-columns:1fr 570px;gap:30px;padding:30px 60px 30px 30px;
      font:400 28px/1.5 "HRSD Gov";direction:rtl}
    #og .t{display:flex;flex-direction:column;justify-content:center}
    #og .t svg{height:120px;width:auto;align-self:flex-start;margin-bottom:44px}
    #og .t b{font-size:68px;font-weight:800;line-height:1.3}
    #og .t span{color:var(--b20);margin-top:22px}
    #og .t i{width:110px;height:8px;border-radius:4px;background:var(--or);margin-top:30px}
    #og .c{font-size:16px;height:570px}</style>
    <div id="og"><div class="t"><b>عشر سنوات<br>في خمس لوحات</b><span>لوحة تفاعلية لقطاع التنمية<br>بمنطقة الباحة، <span dir="ltr">2016–2026</span></span><i></i></div><div class="c"></div></div>`;
  card.querySelector('.t').prepend(document.querySelector('.logo svg').cloneNode(true));
  const c = clock.cloneNode(true);
  c.setAttribute('viewBox', [box.x, box.y, box.width, box.height].join(' '));
  card.querySelector('.c').append(c);
  document.documentElement.append(card);
});
await page.screenshot({ path: join(ROOT, 'src', 'assets', 'og.jpg'), type: 'jpeg', quality: 88, clip: { x: 0, y: 0, width: 1200, height: 630 } });
await browser.close();
