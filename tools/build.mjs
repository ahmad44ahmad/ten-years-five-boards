// Builds dist/index.html: one self-contained file (fonts, styles, data, scripts inline), ready to paste
// into a Google Sites embed. Usage: node tools/build.mjs [--no-minify]
import { copyFileSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, extname, join, posix, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';
import { charset } from './charset.mjs';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const MIME = { '.woff2': 'font/woff2', '.otf': 'font/otf', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.png': 'image/png' };

const read = p => readFileSync(join(SRC, p), 'utf8');
const fail = msg => { throw new Error('build: ' + msg); };

// url(../fonts/x.woff2) inside a stylesheet -> url(data:font/woff2;base64,...)
function inlineUrls(css, cssPath) {
  return css.replace(/url\((?!data:)([^)'"]+)\)/g, (_, ref) => {
    const file = posix.join(posix.dirname(cssPath), ref);
    const type = MIME[extname(file)] || fail(`no MIME type for ${file}`);
    return `url(data:${type};base64,${readFileSync(join(SRC, file)).toString('base64')})`;
  });
}

async function styles(html, minify) {
  const block = /(?:<link rel="stylesheet" href="([^"]+)">\n)+/;
  const m = html.match(block) || fail('no <link rel="stylesheet"> block in src/index.html');
  const files = [...m[0].matchAll(/href="([^"]+)"/g)].map(x => x[1]);
  // the order of the files is the cascade order: media.css and fit-stage.css win by coming last
  let css = files.map(f => inlineUrls(read(f), f)).join('');
  if (minify) css = (await esbuild.transform(css, { loader: 'css', minify: true, charset: 'utf8' })).code;
  return html.replace(block, () => `<style>\n${css}</style>\n`);
}

function includes(html) {
  return html.replace(/<!-- build:include (\S+) -->/g, (_, f) => read(f).replace(/\n$/, ''));
}

function data(html) {
  return html.replace(/<script id="data" type="application\/json" data-src="([^"]+)"><\/script>/, (_, f) => {
    // compact JSON, with every "</" written "<\/" so no string can close the script element
    const json = JSON.stringify(JSON.parse(read(f))).replace(/<\//g, '<\\/');
    if (/<!--/.test(json)) fail(`${f} holds "<!--", which an inline script cannot carry`);
    return `<script id="data" type="application/json">${json}</script>`;
  });
}

async function scripts(html, minify) {
  const tags = [...html.matchAll(/<script data-src="([^"]+)"><\/script>/g)];
  for (const [tag, f] of tags) {
    // a classic script (IIFE) in the same place as before, never type="module": the Google Sites embed
    // has only ever run the classic form
    const out = await esbuild.build({ entryPoints: [join(SRC, f)], bundle: true, format: 'iife', target: 'esnext', charset: 'utf8', minify, legalComments: 'none', write: false, logLevel: 'silent' });
    const code = out.outputFiles[0].text;
    if (/<\/script|<!--/i.test(code)) fail(`${f} bundles a "</script" or "<!--" that would end the inline script`);
    html = html.replace(tag, () => `<script>\n${code}</script>`);
  }
  return html;
}

// The fonts are subsets: refuse a character the original face draws and the subset lost (re-run tools/fonts/subset.py)
function fontCoverage() {
  const cov = JSON.parse(read('fonts/coverage.json')), used = charset();
  for (const [file, f] of Object.entries(cov.fonts)) {
    const orig = new Set(f.original), sub = new Set(f.subset);
    const lost = used.filter(c => orig.has(c) && !sub.has(c));
    if (lost.length) fail(`${file} lacks ${lost.map(c => String.fromCodePoint(c) + ' U+' + c.toString(16).toUpperCase()).join(', ')}, which the page uses: run\n  uv run --no-project --with fonttools==4.69.1 --with brotli==1.2.1 python tools/fonts/subset.py`);
  }
}

// The scripts' colours (src/scripts/core/palette.js) must equal the identity tokens of the same name in tokens.css
async function paletteSync() {
  const hex = v => v.trim().toLowerCase().replace(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/, '#$1$1$2$2$3$3');
  const tokens = Object.fromEntries([...read('styles/tokens.css').matchAll(/--([\w-]+):\s*([^;}]+)/g)].map(m => [m[1], m[2]]));
  const { C } = await import(pathToFileURL(join(SRC, 'scripts', 'core', 'palette.js')).href);
  const drift = Object.entries(C).filter(([k, v]) => k in tokens && hex(tokens[k]) !== hex(v));
  if (drift.length) fail('palette.js drifts from tokens.css: ' + drift.map(([k, v]) => `${k} ${v} vs --${k} ${tokens[k]}`).join(', '));
}

export async function build({ minify = true, out = join(ROOT, 'dist', 'index.html') } = {}) {
  fontCoverage();
  await paletteSync();
  let html = read('index.html');
  html = await styles(html, minify);
  html = includes(html);
  html = data(html);
  html = await scripts(html, minify);
  // one link may stay: the tab's icon, written into the page itself
  if (/data-src=|build:include|<link (?!rel="icon" href="data:)/.test(html)) fail('a build marker was left unresolved');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  // the link-preview picture: read by WhatsApp and the like from the published address, never by the page
  copyFileSync(join(SRC, 'assets', 'og.jpg'), join(dirname(out), 'og.jpg'));
  return { out, bytes: Buffer.byteLength(html) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const r = await build({ minify: !process.argv.includes('--no-minify') });
  console.log(`${relative(ROOT, r.out)}  ${r.bytes.toLocaleString('en-US')} bytes`);
}
