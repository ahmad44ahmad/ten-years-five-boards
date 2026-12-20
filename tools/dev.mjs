// Local preview: builds dist/index.html unminified, rebuilds on every change under src/, and serves it at
// http://localhost:4173 (reload the page after a rebuild). Usage: node tools/dev.mjs [--port N]
import { createServer } from 'node:http';
import { readFileSync, watch } from 'node:fs';
import { join } from 'node:path';
import { ROOT, build } from './build.mjs';

const args = process.argv.slice(2), i = args.indexOf('--port'), port = i < 0 ? 4173 : +args[i + 1];
const out = join(ROOT, 'dist', 'index.html');
let timer = 0;
const rebuild = async () => { try { await build({ minify: false, out }); } catch (e) { console.error(e.message); } };
await rebuild();
watch(join(ROOT, 'src'), { recursive: true }, () => { clearTimeout(timer); timer = setTimeout(rebuild, 150); });
createServer((req, res) => {
  if (req.url.split(/[?#]/)[0] !== '/') { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(readFileSync(out));
}).listen(port, '127.0.0.1', () => console.log(`serving dist/index.html at http://localhost:${port} (Ctrl+C to stop)`));
