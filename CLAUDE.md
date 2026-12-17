# Bantay Vet: notes for Claude

A concept site for a made-up vet clinic (sample content, always labelled "concept"). Astro 7 + React 19,
JavaScript, static output. The README covers what the site does and how to run it.

## Run and test

- `npm run build`, then `npx astro preview --port 4322 --host 127.0.0.1` (the port is fixed in
  `cypress.config.js`), then `npx cypress run`.
- From a Claude shell in VS Code, unset `ELECTRON_RUN_AS_NODE` and `CHROME_CRASHPAD_PIPE_NAME` before
  running Cypress.
- `astro preview` keeps the file list it saw at start: restart it after every build.

- Writing Cypress tests (lessons from the 2026-12-07 sweep):
  - On an Astro page, fake only what the test needs: `cy.clock(t0, ['Date', 'setInterval',
    'clearInterval'])`, or `['Date']` for a frozen date. A bare `cy.clock(t0)` fakes `setTimeout`
    too, and the islands never hydrate.
  - `cy.clock` goes back to its start time on every page load. Alias it, and after `cy.reload()`
    call `cy.get('@clock').invoke('setSystemTime', t0 + elapsed)`. One big `cy.tick` also runs
    every timer the page starts along the way.
  - `astro-island[ssr]` going away doesn't mean the island's effects have run. `hydrated()` must
    wait for a marker an effect sets, and before moving the clock or firing an event, assert the
    clock-driven render of every island the test checks afterwards.
  - Cypress scrolls the target to the top edge: in on-screen checks act with
    `{ scrollBehavior: 'center' }`. `html { scroll-behavior: smooth }` animates `scrollIntoView`,
    so use `{ behavior: 'instant' }` before measuring.
  - Cypress's Electron on Windows draws a ~15 px scrollbar: use
    `document.documentElement.clientWidth` for the layout width, not `innerWidth`.
  - For `clamp()` and `min()` sizes, work out every term at the real root size and width (rem
    terms grow with text size), then measure in the browser before claiming a size.
  - Make sure a red-first run fails for the bug's reason, not at a position or timing check.

## Decisions (don't re-ask)

- The next free times, the taken slots and today's row in the hours depend on the clock, so they are
  worked out in the browser after load, never at build time, in Manila time wherever the visitor is
  (`src/lib/manila.js`). The page reads the clock again every minute, when the tab comes back and on
  Confirm booking, and days are matched by date, so a page left open overnight stays right.
- The booking form has one shared error line, not a message under each field (decided 2026-12-07).
  The field in error is marked invalid and linked to that line.
- React's ~72 KB (gzipped) in the browser is accepted. Only the first screen with its booking form and
  the hours table run React; everything else is plain HTML.
- Fonts come from Astro's Fonts API, served by the site. The size-matched fallback face is written by
  hand in `global.css` (`optimizedFallbacks: false`), because Astro measured the latin-ext file
  (no a-z) and made it too wide, so the page jumped when Figtree arrived.
- The Figtree latin file stays preloaded (gap 8, measured 2026-12-08, medians of 5 runs on a throttled
  phone profile). Without the preload, first text came 2.43 → 2.35 s (within noise), but the largest
  paint got slower (2.68 → 2.98 s) and layout shift grew (0.02 → 0.032), because the font swap moves
  the hero photo.
- Photos live in `src/assets/img`; their credits are in `public/img/credits.json` and the footer. The
  build makes 640, 960 and 1280 px WebP copies plus one at the photo's own width (at most 1920 px);
  each `img` says how wide it shows (`sizes`). The 960 copy is for common phones (412 px at 1.75x needs
  about 720 px): on such a phone the three photos went from 416 to 259 KiB.
- Text sizes are in rem, so they follow the browser's default font size. Spacing and media queries
  stay in px. Never set a root font-size. With very large text on a small phone, a time range in the
  hours breaks after its dash.
- Sections grow with the screen up to 1,440 px, then stay centred (content 1,328 px wide). The concept
  bar, header, emergency bar, hero text and footer keep the same side space (`--edge` in
  `global.css`), so on very wide screens everything starts on one line; the hero photo and the bars'
  colour still run edge to edge. The hero text measures the hero (`100cqw`), as it sits in a grid
  column.
- Confirm booking is disabled until the booking form's script runs. Meanwhile it is dimmed with a
  turning ring, so it reads as "loading", not broken.
  - Under reduced motion the ring turns slowly (one turn in 6 s, not 0.8 s) rather than stopping: a
    still ring reads as stuck (the Modern Web Guidance spinner guide: slow it down, don't stop it).
  - In high contrast mode the ring keeps its gap (`forced-color-adjust: none`, GrayText), otherwise
    every border takes one colour and it closes into an "O".
  - With JavaScript off the form can't work: a `<noscript>` style in the layout's head hides the ring
    and shows a "not allowed" cursor, and a note under the button says "Booking online needs
    JavaScript turned on." The style's cursor rule starts with `html` (and covers `:hover`) to outrank
    the page's stylesheet, which Astro puts after it in the head. The same rule is on all three concept
    sites.

## Gaps marked "fine as it is" (2026-12-08)

- **The map's + and − buttons don't respond.** The map ignores the pointer (`pointer-events: none`) so
  a one-finger swipe or the mouse wheel scrolls the page instead of being caught by the map. The
  "Open the map" link under it opens the full, movable map.
- **The chosen pet and time print with a pale label.** Browsers drop background colours when
  printing, so the white label on the chosen chip prints pale grey. The chip keeps its heavier
  outline, which still marks the choice, and the label stays readable.
- **The emergency bar is two lines tall on 430–520 px phones.** At those widths its text fits on one
  line in one font but not the other, so it jumped when Figtree arrived. It now always takes two
  lines there, so it never jumps.
- **The icon files can't be re-made from the repo.** The script that drew them is gone. They are
  finished files in `public/`; if they ever change, they get redrawn.
- **The site doesn't follow the phone's own text-size setting** (only the browser's). That needs a new
  meta tag plus breakpoints in text units, and only Chrome and Edge 146 support it so far. Revisit when
  more browsers do.
