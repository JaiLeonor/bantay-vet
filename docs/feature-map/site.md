# Bantay Vet site (one page)

## How to reach it

- Run: `npm install`, then `npm run dev` (http://localhost:4321), or
  `npm run build && npm run preview` (http://localhost:4321, the built site).
- No login. One page; sections: the hero with next free times (no id; the logo's
  `#top` link goes to the very top of the page), `#book`, `#services`, `#vets`,
  `#find`. The yellow emergency bar sticks to the top (on paper it prints in place).
- Any unknown address shows the 404 page (`src/pages/404.astro`, built as
  `dist/404.html`). Its header links go back to the home page (`/#services` etc.).

## How to drive it

- Next free times: three buttons in `#hero-slots`, named by what they show,
  e.g. "Today 10:00 am". Tapping one sets `#day` and the time radio, scrolls so
  Pet's name is on screen and focuses it. Tapping one while the confirmation
  shows starts a new booking with that time.
- Booking: pet radios (`input[name=pet]`), `input[name=petName]`, `#service`, `#day`,
  time radios in `#times` (taken ones are disabled), `input[name=owner]`,
  `input[name=phone]`. `#day` option values are dates (`2026-12-08`), not positions.
- "Confirm booking" is disabled until the page's script is running; meanwhile it is
  dimmed with a turning ring (slower under reduced motion, one turn in 6 s; in high
  contrast it keeps its gap). With JavaScript off the ring is hidden (a `<noscript>`
  style in `src/layouts/Layout.astro`) and a note under the button says booking
  needs JavaScript. It checks, in
  order: pet's name, time, owner, phone are filled in; the mobile number looks like
  one (spaces, brackets, dots and dashes are ignored, then 10-13 digits with an
  optional leading +, e.g. `0917 123 4567` or `+63 917 123 4567`; otherwise
  "Please enter a mobile number, like 0917 123 4567."); the chosen time is still
  free right now (otherwise "That time has passed. Please choose another." and the
  time is cleared). The message shows in `#book-error`; the field at fault gets
  `aria-invalid="true"`, a red outline and focus, and editing clears it.
- Changing the day clears the time. On success `#book-done` appears; a same-day
  booking says "We'll text … to confirm.", a later day "… the day before."
  "Book another visit" resets everything and re-reads the clock.
- The map is a still preview (it ignores the mouse and touch); "Open the map"
  under it opens OpenStreetMap.
- Text sizes are in rem, so the browser's text size setting scales them (24 px
  "Very large" = 1.5×). With very large text on a small phone, the hours break
  after the dash (`@media (max-width: 17.5em)`, em = the browser's text size).
- Photos live in `src/assets/img/` and are resized to webp at build time
  (640/960/1280/1920 px, `src/lib/photos.js`, called in `src/pages/index.astro` and
  passed as a `photo` prop). Each `<img>` has a hand-written `sizes`; if a layout
  width changes, update it (the S03 `sizes` test checks it at 390/768/1440).
  `public/img/credits.json` stays where it was.
- Icons: `public/favicon.ico` (48 px), `favicon.svg`, `apple-touch-icon.png`
  (180 px, opaque), linked in `src/layouts/Layout.astro`.
- Sections stop growing past a 1440 px screen (content 1328 px, centred); the
  hero, header, emergency bar and footer still run full width, but their content
  keeps the same side space (`--edge`), so everything starts on one line.

## Tests (Cypress)

- Build and serve the built site on port 4322, then run the suite:
  `npm run build`, `npx astro preview --port 4322 --host 127.0.0.1`, then in
  another terminal `npm test`. From a Claude shell in VS Code:
  `env -u ELECTRON_RUN_AS_NODE -u CHROME_CRASHPAD_PIPE_NAME npx cypress run`
  (add `--spec cypress/e2e/<file>.cy.js` for one file).
- Specs are in `cypress/e2e/`, shared helpers in `cypress/support/helpers.js`
  (frozen Manila clock, waiting for hydration, filling the form, contrast maths,
  media emulation). Each test name starts with its sweep item id (S01, S38...).
  `gaps.cy.js` covers the gaps fixed on 2026-12-08 (S14 text size, S03 photos,
  S49 wide screens, S52 icons, gap 2 loading look) and the later N items (N1
  JavaScript off, N2 high contrast, N4 one left edge, N5 960 px photos). Cypress
  can't turn JavaScript off: the N1 test reads the served HTML with DOMParser and
  puts the head's `<noscript>` style into effect by hand. The browser text size is changed with
  `Page.setFontSizes` through the DevTools protocol (reset to 16 after).

## Known traps

- Free times and "today" come from the current Manila date, filled in after load.
  Before that `#hero-slots`, `#day` and `#times` are empty. Wait for
  `#hero-slots li`. Sundays are closed, so "today" may have no times.
- The clock is read once and shared by the booking form and the hours table, then
  re-read every minute, when the visitor comes back to the tab, on confirm and on
  "Book another visit". In tests, freeze it with `cy.clock(time, ['Date'])` (only
  Date, so the page's timers still run); after moving it with `setSystemTime`,
  dispatch `visibilitychange` or confirm to make the page notice.
- Which slots show as taken is a fixed pattern per date, so it's the same all day
  but changes daily. Don't hard-code times in tests.
- `html { scroll-behavior: smooth }`: Cypress's `scrollIntoView()` and
  `window.scrollTo` animate, so measure after `scrollIntoView({ behavior: 'instant' })`
  or retry the assertion until the scroll settles.
- Scroll padding is 72 px, and 112 px at 520 px and below (two-line emergency bar).
- Media emulation (print, forced colours) goes through the DevTools protocol; send
  it inside `cy.then` and read styles with the page's own window
  (`el.ownerDocument.defaultView.getComputedStyle`).
- Figtree is served from the site (`/_astro/fonts/`) by Astro's Fonts API under a
  hashed family name (`Figtree-<hash>`); the size-matched Arial fallback is
  `'Figtree fallback'` in `global.css`.
