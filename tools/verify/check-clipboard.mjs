// Real clipboard, real paste: copyText() at the top of a page and inside a frame like the Google Sites embed (cross-origin,
// sandboxed, no clipboard-write).   node tools/verify/check-clipboard.mjs [path/to/copy.js]
// It replaces what the machine's clipboard holds: the other checks use a stand-in (CLIPBOARD in figures.mjs).
import { createServer } from 'node:http';
import { chromium, webkit, devices } from 'playwright';
import * as esbuild from 'esbuild';
import { fileURLToPath } from 'node:url';
const src = process.argv[2] || fileURLToPath(new URL('../../src/scripts/core/copy.js', import.meta.url));
const js = (await esbuild.build({ entryPoints: [src], bundle: true, format: 'iife', globalName: 'K', write: false })).outputFiles[0].text;
const SB = 'allow-scripts allow-popups allow-forms allow-same-origin allow-popups-to-escape-sandbox allow-downloads allow-storage-access-by-user-activation';
const VP = '<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">';
const OG = 'https://example.org/page/';
const page = `${VP}<meta property="og:url" content="${OG}"><button id=new>new</button> <button id=old>API only</button><textarea id=t></textarea><p id=r></p><script>${js}
const r=document.getElementById('r');document.getElementById('new').onclick=async()=>{r.textContent='new:'+await K.copyText(K.shareUrl('#1:k=c,y=2021-2026'))};
document.getElementById('old').onclick=()=>navigator.clipboard.writeText('x').then(()=>r.textContent='old:true',()=>r.textContent='old:false')</script>`;
let port; const srv = createServer((q, s) => { s.setHeader('content-type', 'text/html');
  s.end(q.url === '/top' ? `${VP}<iframe style="width:100%;height:500px;border:0" sandbox="${SB}" src="http://127.0.0.1:${port}/mid"></iframe>` : q.url === '/mid' ? `${VP}<iframe style="width:100%;height:420px;border:0" src="/page"></iframe>` : page); });
await new Promise(ok => srv.listen(0, ok)); port = srv.address().port;
let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}`); };
for (const [name, type, opt] of [['Chromium', chromium, {}], ['WebKit', webkit, {}], ['WebKit, iPhone profile', webkit, devices['iPhone 15']]]) {
  const b = await type.launch(type === chromium ? { channel: 'chromium' } : {});
  for (const where of ['page', 'top']) {
    const ctx = await b.newContext(opt), p = await ctx.newPage(), log = []; p.on('console', m => log.push(m.text()));
    await p.goto(`http://localhost:${port}/${where}`);
    const f = where === 'page' ? p.mainFrame() : (await p.waitForSelector('iframe'), await (async () => { for (;;) { const x = p.frames().find(x => x.url().endsWith('/page')); if (x) return x; await p.waitForTimeout(50); } })());
    const press = async id => { await f.waitForSelector(id); opt.hasTouch ? await f.tap(id) : await f.click(id); await f.waitForFunction(() => document.getElementById('r').textContent); const v = await f.textContent('#r'); await f.evaluate(() => { document.getElementById('r').textContent = ''; }); return v; };
    const v = await press('#new'), noise = log.length, at = where === 'page' ? 'top page' : 'Sites-like frame';
    check(v === 'new:true', `${name}, ${at}: copyText says it copied`);
    const paste = async () => { await f.fill('#t', ''); await f.click('#t'); await p.keyboard.press('ControlOrMeta+v'); await p.waitForTimeout(200); return f.inputValue('#t'); };
    const got = await paste(), want = (where === 'page' ? `http://localhost:${port}/page` : OG) + '#1:k=c,y=2021-2026';
    // Playwright's WebKit for Windows says navigator.clipboard wrote and writes nothing, with no code of ours on the page. When
    // the paste is not the link, the bare call is the control: if its own "x" cannot be pasted either, this shows nothing
    const deaf = got !== want && where === 'page' && await press('#old') === 'old:true' && await paste() !== 'x';
    if (deaf) console.log(`--    ${name}, ${at}: the paste cannot be checked, this engine's own navigator.clipboard writes nothing here`);
    else check(got === want, `${name}, ${at}: the pasted text is the share link (${got === want ? got : got ? 'it is something else' : 'empty'})`);
    check(noise === 0, `${name}, ${at}: no console message` + (noise ? ': ' + log[0].slice(0, 120) : ''));
    if (where === 'top') { const o = await press('#old'); console.log(`      for comparison, navigator.clipboard alone there: ${o}, console messages: ${log.length - noise}`); }
    await ctx.close();
  }
  await b.close();
}
srv.close(); console.log(`\n${bad ? 'FAIL' : 'PASS'}: clipboard, ${bad} failed.`); process.exit(bad ? 1 : 0);
