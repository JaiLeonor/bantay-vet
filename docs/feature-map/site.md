# Bantay Vet site (one page)

## How to reach it

- Run: `npm install`, then `npm run dev` (http://localhost:4321), or
  `npm run build && npm run preview` (http://localhost:4321, the built site).
- No login. One page; sections `#top` (hero with next free times), `#book`,
  `#services`, `#vets`, `#find`. The yellow emergency bar sticks to the top.

## How to drive it

- Next free times: three buttons in `#hero-slots`, named "Book <day> at <time>".
  Tapping one sets `#day` and the time radio, scrolls to `#book` and focuses the
  pet's name.
- Booking: pet radios (`input[name=pet]`), `input[name=petName]`, `#service`, `#day`,
  time radios in `#times` (taken ones are disabled), `input[name=owner]`,
  `input[name=phone]`. "Confirm booking" checks pet's name, time, owner, phone in
  that order (`#book-error`). Changing the day clears the time. On success
  `#book-done` appears and "Book another visit" resets everything.

## Known traps

- Free times and "today" come from the current Manila date, filled in after load.
  Before that `#hero-slots`, `#day` and `#times` are empty. Wait for
  `#hero-slots li`. Sundays are closed, so "today" may have no times.
- Which slots show as taken is a fixed pattern per date, so it's the same all day
  but changes daily. Don't hard-code times in tests.
