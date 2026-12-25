# CLAUDE.md: ten-years-five-boards

An interactive Arabic (RTL) dashboard in five boards. The deliverable is ONE self-contained HTML file,
`dist/index.html`, that is pasted whole into a Google Sites embed and also served by GitHub Pages. `src/` is the
source of truth; `dist/` is built, never committed. The repository is public: no secrets, keys or personal data.

## Commands
```
npm ci                      # once; then `npx playwright install chromium` for the checks
npm run build               # dist/index.html, minified   (node tools/build.mjs --no-minify for a readable build)
npm run dev                 # rebuild on change, serve at http://localhost:4173
npm run check:copy          # events.json against the register's totals; the figures in the prose and src/data/context.js, recomputed
npm run verify              # the laptop stage and print by rules of their own: figures, overlaps, cuts, scroll, contrast, interactions, the five printed pages
npm run verify:phone        # the phone view: layout, figures, touch (PHONE_ENGINES=chromium,webkit for Safari's engine)
npm run verify:play         # the years on board 1: play, hold, go on, the opening, a period by drag; the navy bar's edges
npm run verify:keys         # keyboard reach and names on every board
npm run verify:clipboard    # a real copy and paste of core/copy.js, on a page and in a Sites-like frame; REPLACES what your clipboard holds
npm run diff:v1             # NOT a gate: what changed on the laptop since v1 (tag v1-single-file), pixels + DOM; read it at each stage's end
npm run og                  # redraw src/assets/og.jpg, the link-preview picture, from the built page (build first)
npm run perf                # render time per board, v1 against the build (a measurement, not a gate)
npm test                    # build + check:copy + verify + verify:keys + verify:phone + verify:play + verify:clipboard
```
The checks run in Playwright's full Chromium in the new headless mode (channel `chromium`): its default headless
shell renders v1 against itself with pixel noise, the full browser does not. `PW_CHANNEL=chrome` uses an installed Chrome.
`verify` takes `--new`, `--shots DIR` and `--self-test` (one planted fault per rule, each caught by its own message).
`verify:phone` takes `--only layout|window|content|touch|framing`. `diff:v1` takes `--only <scenario>`, `--base`, `--new`,
`--allow-attrs a,b` and `--self-test`. A page that fails `verify`, and every difference of `diff:v1`, is a picture in `.verify/out/`.
- `tools/verify/figures.mjs` holds what the checks share: the totals typed by hand (`TALLY`, `XL`, `REF`), the figures computed
  in Node from `events.json`, and the reader that takes them off the page by name. It imports nothing from `src/scripts`.
- Only `check-clipboard.mjs` uses the machine's own clipboard. Any other check that presses «نسخ رابط العرض» first installs
  `CLIPBOARD` (figures.mjs), a stand-in. Playwright's WebKit for Windows claims to write and does not: such a paste is named, not counted.

How `diff:v1` compares:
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
- Version 3 changes texts and drawings on purpose, stage by stage. Outside the stage's task no text, number, colour or order
  changes. Board 1's reference KPIs: 242 events, 54 turning points, 64 emirate-ministry meetings, 47 about the rehabilitation centre.
- `src/data/events.json` is exported from the register's approved list by the register's own script and checked against its
  workbook there. Never edit an event here by hand: correct it in the register and export again. Board 5 (`xl`) is a count of its own.
- Keep RTL, the identity tokens in `:root` (navy #0F3144, teal #269798, orange #F7941D, ...) and HRSD Gov.
- `src/data/context.js` holds official figures for context, each with its period and source. They are never added to the counts of
  events, and nothing is compared across two `series`. `show: false` stays unshown. They appear in three places: the window
  «أرقام رسمية للسياق» (`official.js`: listed by topic, never charted), the last line of board 1's reading card (`LINE`), and board 3's second and
  third readings (`GOV`: people and associations of the ten governorates).
- Board 1's reading card (`ins()` in decade.js, its sentences in `SAYS`, copy.js) has five lines at most. A share always comes with its
  count, and under ten events the counts stand alone. `reading()` in figures.mjs computes the same lines apart from the page, and `verify`
  and `verify:phone` compare them under 174 selections, with the words in the middle of the clock and the ring (`noun()`): a new sentence changes both.
- A cell of the heat map with no events stays a button (the checks read all 99) with `aria-disabled` and without `act()`: its class `.hit` would keep the tooltip
  from a tap. Playwright's `click()` and `tap()` wait for such a button to be enabled: a check presses it by its place on the screen.
- The heat map orders its topics by the whole decade's totals, whatever is selected or playing; `TP` keeps its own order for the rest.
  The dotted ring round the clock is the average month: absent while the years play, so board 1 is drawn once more when they end.
- Board 2: `group()` in flow.js alone says which group an event belongs to; the laptop, the phone and the side card read it. The 163 events with
  no role of the emirate (`r0`) are shown as `r0e` (59, it leads) and `r0o` (104, others lead). The second name keeps «بلا دور موسوم»: others also
  lead 19 events with a role. Never call them independent: 7 are meetings of the emirate and the ministry.
- Board 2's pin is the laptop's alone, and lives in flow.js (`tooltip.js` serves every board): the first press lights a path and shows `#pin`, the
  second opens its events, Escape lets go but only closes a dialog that is open. It is kept by name, so a redraw finds it again or drops it.
- On the phone a touch beside board 2's ribbons opens the nearest target within 12 px (`near`, flow.js), which among packed ribbons is often a neighbour of the
  thin one. A check of it sends the click to the point itself: Safari's engine moves a real tap to a target by itself, with or without `near`.
- Board 2's side card: a bar's height goes by the square root of its group's events (.45 to 1.05rem); under ten events there is no percentage.
- `paths()` in figures.mjs computes board 2 apart from the page, and `verify` and `verify:phone` read it under 174 selections in each of the three
  lenses: a new group or lens changes both. The group labels may be long; `spread()` keeps them off each other, and the checks look.
- Board 3's bands (`edge`, `dawn` in map.js) are drawn by eye for the map alone: never call them borders. Moving a place or a border: the checks ask the
  drawn shapes whether each place still stands in the band `GOV` gives it.
- Board 3's three readings (`READS`, `st.read`) select nothing: «clear» leaves them, the link leaves them out, and Play goes back to the events. The
  rate for 10,000 people sizes, orders and headlines nothing: the counts run from 1 to 9, so it follows the count between brackets, for the whole
  decade alone. Raghadan (`ba`) never has one: its 7 events name Raghadan, its people are all of Baha's. The associations open no events and know no filter.
- The caravan's line joins «قافلة نماء الباحة» alone (topic `g` holds a second caravan), by the dates of its four named stops, not by its road: keep
  both in the words beside the map. Its two bends a leg (`BEND`, one set for each view) come from a search over every period that holds 2023: a leg
  through the name of a place seems to stop there, so the checks ask for 3 px. Moving a label may need new bends.
- Board 3's key comes before the map in the markup, for the keyboard; on the laptop its words stand over its buttons, so that a button stays under
  the pointer that pressed it. Tooltips on board 3 go through `hint()` (tooltip.js): a place holds dots with tooltips of their own.
- The dot chart's groups: `group()` in map.js alone decides, in this order: a place is named, the centre is concerned, who leads. Orange on board 3
  means a turning point and nothing else.
- On the map every word is kept off the others, the discs and the key by measure, at 360, 390 and 1560 px: a longer label or a new line needs
  `verify` and `verify:phone`. Digits between brackets go in one left-to-right piece, or the halo of the digits covers a bracket.
- `spots()` in figures.mjs computes board 3 apart from the page; a new group, reading or band changes both.
- A button that shows a count says it in its name too (`#dleg`, `#rate`, `#pm`): `CALLED` compares the two. The legend's names begin with the lead's name and «،», by which
  the checks find them.
- Whatever has a tooltip and opens a dialog takes `hint()`, not `hov()`: the focus that the closed dialog gives back would leave the tooltip hanging.
- Board 4's links: one between each two appearances, dotted at three years or more (11 of 61). A dotted link is a silence of the register, not of the
  programme: the footer says so, and no word on the board may say «stopped».
- Board 4's curve has two definitions, both written in the card. Solid: seen at that age or after it, or in 2025 or 2026; dotted: seen at that very age. The
  second half of the first moves the last point alone (9 of 13; by the first half it would be 7), for the cohort of 2019 comes to seven only in 2026.
  It is another definition, not a correction: never call it one, and put nothing of it in `corrected()`.
- Board 4's matrix: the number in a cell counts programmes, the list it opens holds events, each once (`once()`: some belong to two programmes). On a phone a
  tap opens the list and shows no tooltip, so the title of the list says what the tooltip would (`COHORT`, copy.js).
- At 360 px those cells are 24.2 px wide, with nothing to spare: no gap in the grid (it is drawn inside the cell) and the year alone before the row. Anything
  added there needs `verify:phone`, which taps all 45 of them 9 px off their middle.
- `cells()`, `points()` and `LISTS` in figures.mjs compute board 4 apart from the page; a new cell, point or definition changes both.
- Board 5's chart has two scales that do not compare, and the key says so: the height of a column for the posts (largest 434), the area of a circle for the
  events (largest 23). `rm` in emirate.js is the largest radius at which every year's circle stands inside its own column: 2016 decides it. The bars of the
  classes share a third scale, the largest class of any year (7).
- `lens()` fills the texts (`plans()`, `card()`) before it measures the drawing: their height is what decides the drawing's.
- The button in board 5's card counts events of the register (`x` of events.json), another count than the board's (`xl`): the note under it says so. Never add the two.
- `PLANS` (copy.js) is not in events.json, but for events 759 and 1005. `check-copy` holds it to a table typed by hand from the workbook that the board's footer
  names, each line with the register's rows that say the same.
- The window of events (`evidence.js`): `#dl` holds an `<h3>` and an `<ol>` for each year. Only events are `li`, and an event's text is its first `p`: the checks count on
  both. What sifts it (`#find`) stands after `#dx`, for `sheet()` takes the header's first button as the closing one. Search and button start afresh at each opening.
- The search reads every word that stands on an event, badge included, and the name of its month, which does not (`MO`; `MONTHS` in figures.mjs). A short word also finds
  the inside of others: «مئة» is spelled like the end of «التنمية» there. «مسئول» and «مسؤول» stay two words. `fold()` gives several spellings one; `alike()` in figures.mjs does it apart from the page, by a table
  of its own: a new spelling changes both. On a phone `--tall` holds the sheet's height while it is sifted, or the field would sink under the keyboard.
- The badge «مصدر رسمي» belongs to six names (`OFFICIAL`, copy.js, and typed again in figures.mjs): 159 events; the other 83 say «مصدر علني آخر», which is no judgement:
  a few of those accounts are of public bodies. A source new to the register is «آخر» until the owner of the page says otherwise.
- The printing (`print.js`): Ctrl+P prints the board on screen. The button prints five pages: `each()` (controls.js) draws the boards in turn, `sheet()` copies
  what then stands on the stage into an `article` of `.sheets`, beside the body. The order is the rule: the reader's board is put back first, the copies come in last, and
  nothing is drawn while they are there, for `$$()` would find them. So whatever styles the body for a board must serve the copy: `:is(body,article)[data-b…]`.
- An id that a drawing refers to (`url(#…)`) must be renamed in the copy (`sheet()` does it for `clipPath`): found twice, the first counts, and that one is hidden.
- On paper the page is always the stage at its own size (`paper` in fit-stage.js), also from a phone or a narrow window: `render()` runs at the
  change of medium, both ways (`initControls`). What only the column has must be gone by then, and be back after it.
- The copies leave at `afterprint`, or at the next press or key. Board 2's pin stays out of the five pages (`unpinned()`, flow.js), and is in Ctrl+P's.
- In a frame the button is a link (`aim()` renews it at every `render()`): `print()` may be refused there without a word. It is why a link's selection is read on boards 4 and 5 too.
- `verify` holds each of the five pages to what Ctrl+P prints of its board: the same words, read out of the two PDFs (`pagesOf()`, figures.mjs), and the same picture.
- A dialog opens and closes through `core/sheet.js` (Back on the phone, the click beside it). The arrow keys rest while any is open.
- HRSD Gov draws «·» on the baseline, where it reads as a decimal point: never put it between two numbers. Its «²» is an empty glyph
  in all three weights, which the build's guard (is the character in the font?) does not see: write «متر مربع».
- `verify:phone` keeps to six windows at a time (`few()`): a new part takes three at most and closes each. On GitHub's small machines sixty at once did not load in time.
- `verify:phone`'s framing part is timed: on a busy machine one of its checks may fail on any build (seen on stage 1's too, 2026-12-25).
  Run it alone before believing a failure.
- A pressed button takes `--on`, `--on-ink` and `--on-line` (layout.css): white on teal is 3.52 to 1, and the checks ask for 4.5.
- The link to a selection (`src/scripts/share.js`): `#1:k=c,y=2021-2026` on the page's address, or on `og:url`
  inside a frame, where the older `execCommand` goes first and nothing is awaited before it (`core/copy.js`). It is read at the opening and at
  every `hashchange`, by a list of allowed values, and starts from what the page opens with, each board's own reading included (`READING`, controls.js);
  in use the address stays `#1` .. `#5`, and no filter changes it. An open dialog is closed by then: `sheet.js` does it at `popstate`, which comes first.
- Two views. Laptop: a fixed 1560x900 stage scaled by `transform` (`window.__K`); print at 1560x900. Phone (below
  1024 px wide, portrait, or a phone on its side): a scrolling column, so a computer in a narrow window has it too, with a mouse and
  a keyboard. The query is written twice, in `fit-stage.js` and `styles/phone.css`: change both. Scripts ask `narrow()` (core/dom.js); what only the phone has (the dock, the
  next-board button) is created there and removed on the way back, and the filter bar
  gets its controls back in their order (`home` in controls.js).
- The years play on boards 1 and 3. On the first visit board 1 plays them once, fast (`intro()` in controls.js): this
  is how a reader learns that the page moves, instead of a written instruction. Reduced motion turns it off. A board left while they play gives the decade
  back (`go()`, not `stop()`, which the hold and the printing use too); a period that was held goes with the reader to the next board.
- On the phone `#play` first draws the first year, then brings the chart into the band between the tabs and the dock, then
  lets the years go on (`core/frame.js`, the same file in the labour dashboard: change both). The opening waits until 70%
  of the clock has come to rest there, and never scrolls by itself. `phone.mjs` checks both (`--only framing`).
  It reads where the page stands only in a drawn frame: a busy phone tells an old place, and Chromium adds what it has glided since to a jump.
- `compare.mjs` leaves out by name what the laptop stage gained after v1 (`SHOT`, `DOM`): the filter bar's pixels, the pressed
  buttons' colours, the numbers as buttons, `#copy`, `#ctx`, `#find` (and `#dl` is read as v1's one list), `#pin` with `aria-pressed` in the chart of board 2, `#print` (unseen in the picture, its room kept), the navy bar's run to the window's edges. Never widen the tolerance.
  The filter bar's mask lies over an open dialog too: in that strip a change shows in the DOM alone.
- The phone view is judged by `phone.mjs`: no sideways scroll, no label on another, no text under 12 px, every figure
  as computed from the data, every sentence as the copy has it. Look at it in WebKit too: most readers open the link on an iPhone.
- `box()` divides measured sizes by `__K`; `#tip` lives outside the body.
- No CDN, no runtime request outside the file.
- A new text or number in the copy: add it to `tools/verify/check-copy.mjs` if it is derived from the data.
- A new character in any `src` text: rerun the subset (the build says so):
  `uv run --no-project --with fonttools==4.69.1 --with brotli==1.2.1 python -I tools/fonts/subset.py`
  It reads the original fonts from the tag `v1-single-file`; keep that tag.
- New Arabic text in docs: formal language; «التمكين/التأهيل/الحقوق», not «الرعاية».
- An intended visual change shows in `diff:v1` by design: review its pictures in `.verify/out/`, then say what changed. The
  baseline is v1 and stays v1. `verify` cannot see a change of look that breaks no rule, so this review is not optional.
- A correction of fact in the content is named in `corrected()` in `compare.mjs`, which applies it to the copy of v1 that
  the build is compared with. Nothing else goes there. Since 2026-12-22 it carries the approved list of 242 events: the data
  come from `src/data`, held to the totals written out by hand in `TALLY` (figures.mjs), and each sentence the list changed stands in `PROSE`.

## Deploy
`.github/workflows/pages.yml`: every PR and push builds and runs `npm test`; a push to `main` deploys `dist/` to
GitHub Pages (source: GitHub Actions). The published page is byte-for-byte the built `dist/index.html`.
