// Every character the page can draw: the text of src/ (markup, styles, scripts, copy, data) plus printable ASCII
// for the numbers the scripts compose. tools/fonts/subset.py subsets the fonts to it, and tools/build.mjs
// refuses to build when it holds a character the original font draws and the subset does not.
//   node tools/charset.mjs   -> prints the code points as JSON
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SRC = join(fileURLToPath(new URL('..', import.meta.url)), 'src');
const TEXT = new Set(['.html', '.css', '.js', '.json', '.svg']);

const files = dir => readdirSync(dir).flatMap(n => { const p = join(dir, n); return statSync(p).isDirectory() ? (n === 'fonts' ? [] : files(p)) : TEXT.has(extname(p)) ? [p] : []; });

export function charset() {
  const cps = new Set();
  for (let c = 0x20; c < 0x7f; c++) cps.add(c);
  const add = s => { for (const ch of s) { const c = ch.codePointAt(0); if (c >= 0x20) cps.add(c); } };
  const walk = v => typeof v === 'string' ? add(v) : v && typeof v === 'object' ? Object.entries(v).forEach(([k, x]) => { add(k); walk(x); }) : 0;
  for (const f of files(SRC)) {
    const text = readFileSync(f, 'utf8');
    add(text);
    if (f.endsWith('.json')) walk(JSON.parse(text)); // decoded \u escapes, if any are ever written
    if (/\\u[0-9a-fA-F]{4}|\\u\{/.test(text) && !f.endsWith('.json')) throw new Error(`charset: ${f} writes a \\u escape; type the character itself so the font subset sees it`);
  }
  return [...cps].sort((a, b) => a - b);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(charset()));
