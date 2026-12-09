---
name: twenty-handoff
description: Inspect a Twenty app screen (or a part of one) and produce three evidence boards in a Design canvas — Layout, Components and tokens, States. Use to review a screen, hand it off to a developer, or prove a design rule for apps.
---

# twenty-handoff

## Why

Reviewing an app screen by eye, we argue about taste. This skill reads the running screen and its code, and shows what is there:

- **which pieces are Twenty UI as is**, which the app restyles, which it draws itself;
- **which restyled pieces already exist, complete, in twenty-front** — each one is a component worth exposing in Twenty UI, with the file and line that prove it;
- **what sets every size and spacing**: a token, a hard-coded value, the app or the library;
- **what each state changes** on screen.

It serves three uses: a designer checks a screen before showing it, a developer gets a handoff with measures instead of screenshots, and a design rule for apps is written only when a board proves it.

## How

Three boards, always in this order: **1 Layout** (summary, the page, its blocks, their sizes Fixed / Fill / Hug, margins, paddings and gaps), **2 Components and tokens** (summary, where each piece comes from, verdict per block, levels, tokens), **3 States** (summary, the screen at rest, then a close-up of every change in each state, with who draws it and a verdict). Colours: App teal, Twenty UI violet, hard-coded red, twenty-front slate. Measures come from the DOM of the running screen, never typed by hand. What each block assembles comes from the code. The verdict is a judgement: review it.

1. **Export the screen at rest.** `BASE=<url> CLICKS='<menu text>' BLOCKS=1 node scripts/export-dom.mjs <review>/dom <screen> /` (the last argument is the path opened after login). It writes `<screen>.html` and three records: `-blocks.json` (the column and its blocks), `-spacing.json` (each spacing, and who sets it), `-parts.json` (each Twenty UI piece, each container of the app). If the blocks are not the ones you see: `BLOCKS_POINT=x,y`, a point inside the column.
2. **Export the states**: one export per state, same variables plus `STEPS='fill:Exact label=value|blur|click:Text|wait:800'`. At least: at rest, an error, a success, a menu open. Check the expected text is in the `.html`.
3. **Write `<review>/review.json`** after reading the code. Model: `review.example.json`.
   - `modules`: each `mod` of `-parts.json` → the name of its piece, found in the code's imports.
   - `module_levels`: `3` if the piece is imported from `twenty-ui/components/*`. Otherwise it is a primitive, level 2.
   - `app_parts`: `"tag:text"` (the `tag` and `text` of `-spacing.json`) → a name.
   - `blocks`:
     - `dom`: block numbers in `-blocks.json`, starting at 1;
     - `pieces`: `ui_c` component, `ui_p` primitive, `app` custom;
     - `verdict`: `ok`, `warn` or `bad`, with one sentence.
   - `states`: the first is the screen at rest; each has `dom`, `title`, `how`, `notes`, a `kind` (`rest`, `focus`, `error`, `success`, `loading`, `empty`, `disabled`, `open`) and a `verdict`. What changed is found by comparing each export with the one at rest: nothing to mark by hand.
   - `code`: the files read, paths relative to the review folder.

   Judge against Twenty, not against taste: page left-aligned, one column, no width set by the app, a component rather than an assembly that imitates it, no restyled piece.
4. **Build.** First the index of Twenty's Storybook, for each piece's link: `curl -s https://storybook.twenty.com/index.json -o <review>/dom/storybook-index.json`. Then `python3 scripts/build-review.py <canvas>/project <review>/review.json`. The `project/` folder belongs to a canvas created from the Design type, which provides `support.js`. Look at each board, then publish the three `.dc.html` and `canvas.json` to that canvas.

How "set by the app" is decided: the app can only style an element inline (`style={{…}}`), so an inline style is the app's; a CSS module class is Twenty UI's; a px value with no `var(--t-spacing-…)` is hard-coded. A Twenty UI piece counts as restyled only when the app's code writes that property.

With `TWENTY_REPO=<path to a twentyhq/twenty checkout>`, the Components board adds "Restyled, though twenty-front already has it". A piece that is 100 % Twenty UI needs nothing; what matters is a primitive the app restyles (a `style=` on it, read in the app's code) while `twenty-front/src/modules/ui` has the complete component of the same name. Each red line is a candidate to expose in Twenty UI. A page taller than the screen: `VIEWPORT=1440x1400`, and the same `viewport` in `review.json`.

A screen of the product itself (Settings, a table…): add `"source": "twenty-front"` to `review.json`. What the boards call "App" is then "twenty-front"; name its components in `app_parts`, and list them in `pieces` as `front`. If the column misses a block, `BLOCKS_CHILDREN=2`. A state lists what is no longer on screen (a filtered row) as well as what changed.

Without `playwright` installed: `PLAYWRIGHT=<path to its index.mjs>`, and if needed `CHROME_PATH`. Account: `LOGIN_EMAIL` / `LOGIN_PASSWORD`, by default the seed account. Never print a password. Board texts are in English; `HANDOFF_STRINGS=<file.json>` maps each English text to another language.

The States board is a first pass: it shows the states you exported and what changes in each, not the ones you did not trigger (focus, loading, empty, disabled), and it cannot name who draws a menu opened over the page.

A design rule is kept if a board proves it. Quote the board in the rule.
