# CLAUDE.md: ten-years-five-boards

An interactive Arabic (RTL) dashboard in five boards. The deliverable is ONE self-contained HTML file,
`dist/index.html`, that is pasted whole into a Google Sites embed and also served by GitHub Pages. `src/` is the
source of truth; `dist/` is built, never committed. The repository is public: no secrets, keys or personal data.

## Commands
```
npm ci                      # once; then `npx playwright install chromium` for the checks
npm run build               # dist/index.html, minified   (node tools/build.mjs --no-minify for a readable build)
npm run dev                 # rebuild on change, serve at http://localhost:4173
npm run check:copy          # the 22 figures written in the prose, recomputed from src/data/events.json
npm run verify              # against v1 (tag v1-single-file), the laptop stage and print: pixels + DOM + console + requests
npm run verify:phone        # the phone view: layout, figures against v1, touch (PHONE_ENGINES=chromium,webkit for Safari's engine)
npm run verify:play         # the years on board 1: play, hold, go on, the opening, a period by drag; the navy bar's edges
npm run verify:keys         # keyboard reach and names on every board (new behaviour, no v1 to compare)
npm run og                  # redraw src/assets/og.jpg, the link-preview picture, from the built page (build first)
npm run perf                # render time per board, v1 against the build (a measurement, not a gate)
npm test                    # build + check:copy + verify + verify:keys + verify:phone + verify:play
```
The checks run in Playwright's full Chromium in the new headless mode (channel `chromium`): its default headless
shell renders v1 against itself with pixel noise, the full browser does not. `PW_CHANNEL=chrome` uses an installed Chrome.
`verify` takes `--only <scenario>`, `--base`, `--new`, `--allow-attrs a,b` and `--self-test` (v1 against itself,
plus three deliberate mutants that must fail: a colour, a number, and a corner radius only pixels can see).
- Colours are compared exactly: every element's computed colours, opacity and font are part of the DOM comparison.
- A pixel counts as different when a channel moves by more than 8 levels (`--tolerance N`, env `VERIFY_TOLERANCE`).
  On Windows the pixels are exact; on GitHub's Linux runners Chromium draws the same page with up to 6 levels of noise.
- Pixels alone differ, the DOM equal: v1 is reloaded alone, up to 10 times, and the state passes only when v1 itself
  draws the new build's picture. On Linux v1 draws board 4's portrait view two ways (a card's last pixel row white in
  8 of 20 loads, page grey in 12); the summary names such states. A real change never appears among v1's pictures.
- Every check launches Chromium with `ARGS` from `compare.mjs` (`--disable-gpu --disable-partial-raster
  --disable-skia-runtime-opts`): on Linux, without them, curve edges differed by up to 46 levels from run to run.

## How the build works (tools/build.mjs)
- CSS: the `<link rel="stylesheet">` block in `src/index.html` is inlined in that order. **The order is the
  cascade:** `media.css` and `fit-stage.css` must stay last (the portrait rules win by position).
  `url(../fonts/*.woff2)` becomes a data URI.
- Scripts: `src/scripts/fit-stage.js` and `src/scripts/main.js` are bundled by esbuild to classic IIFE scripts,
  inline, in their v1 places. Never `type="module"`: classic inline scripts are the only execution model proven
  inside the Google Sites embed.
- Data: `src/data/events.json` goes into `<script id="data" type="application/json">`, compacted, `</` escaped.
- Logo: `<!-- build:include assets/logo.svg -->`. The ministry logo is used as is: never edited or recoloured.
- Link preview: the `og:` tags in `src/index.html` point to the published address of `og.jpg`, which the build copies
  beside `dist/index.html`. Only link crawlers fetch it; the page itself never does, and the embed does not need it.
- Guards (the build fails): a character the page uses that the subset fonts lack; a colour in
  `src/scripts/core/palette.js` that differs from its token of the same name in `src/styles/tokens.css`; an
  unresolved build marker; `</script` or `<!--` inside an inlined script or the data.

## Rules for changes
- The content is fixed: no text, number, colour or order changes unless that is the task. Board 1's reference
  KPIs: 242 events, 54 turning points, 64 emirate-ministry meetings, 47 about the rehabilitation centre.
- `src/data/events.json` is exported from the register's approved list by the register's own script and checked against its
  workbook there. Never edit an event here by hand: correct it in the register and export again. Board 5 (`xl`) is a count of its own.
- Keep RTL, the identity tokens in `:root` (navy #0F3144, teal #269798, orange #F7941D, ...) and HRSD Gov.
- Two views. Laptop: a fixed 1560x900 stage scaled by `transform` (`window.__K`); print at 1560x900. Phone (below
  560 px wide, portrait, or a phone on its side): a scrolling column. The query is written twice, in `fit-stage.js`
  and `styles/phone.css`: change both. Scripts ask `narrow()` (core/dom.js); what only the phone has (the dock, the
  next-board button, the numbers as filters) is created there and removed on the way back, so the laptop DOM stays v1's.
- The years play on boards 1 and 3. On the first visit board 1 plays them once, fast (`intro()` in controls.js): this
  is how a reader learns that the page moves, instead of a written instruction. Reduced motion turns it off.
- On the phone `#play` first draws the first year, then brings the chart into the band between the tabs and the dock, then
  lets the years go on (`core/frame.js`, the same file in the labour dashboard: change both). The opening waits until 70%
  of the clock has come to rest there, and never scrolls by itself. `phone.mjs` checks both (`--only framing`).
- `compare.mjs` leaves out what the laptop stage gained after v1: board 1's filter bar and the navy bar's run to the
  window's edges (`SHOT`, `DOM`). `play.mjs` checks both. Name any further exception there; never widen the tolerance.
- The phone view is judged by `phone.mjs`, not by v1: no sideways scroll, no label on another, no text under 12 px,
  the same figures as v1. Look at it in WebKit too: most readers open the link on an iPhone.
- `box()` divides measured sizes by `__K`; `#tip` lives outside the body.
- No CDN, no runtime request outside the file.
- A new text or number in the copy: add it to `tools/verify/check-copy.mjs` if it is derived from the data.
- A new character in any `src` text: rerun the subset (the build says so):
  `uv run --no-project --with fonttools==4.69.1 --with brotli==1.2.1 python -I tools/fonts/subset.py`
  It reads the original fonts from the tag `v1-single-file`; keep that tag.
- New Arabic text in docs: formal language; «التمكين/التأهيل/الحقوق», not «الرعاية».
- An intended visual change will fail `verify` by design: review the diff images in `.verify/out/`, then say
  so in the PR; the comparison baseline is v1 and stays v1.
- A correction of fact in the content is named in `corrected()` in `compare.mjs`, which applies it to the copy of v1 that
  the build is compared with. Nothing else goes there. Since 2026-12-22 it carries the approved list of 242 events: the data
  come from `src/data`, held to the totals written out by hand in `TALLY`, and each sentence the list changed stands in `PROSE`.

## Deploy
`.github/workflows/pages.yml`: every PR and push builds and runs `npm test`; a push to `main` deploys `dist/` to
GitHub Pages (source: GitHub Actions). The published page is byte-for-byte the built `dist/index.html`.
