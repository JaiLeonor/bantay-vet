# Bantay Vet (concept vet clinic site)

A concept website for a made-up two-vet clinic for dogs and cats in Quezon City. Bantay Vet is not a real clinic; the vets, address, phone number and prices are sample content. Designed and built by Jairus Leonor (whimsicalcoda) as a portfolio piece.

## What it does

- The next three free appointment times on the first screen, worked out from today's date in Philippine time. Tapping one fills in the booking form.
- A booking form: pet, service with starting price, day, time (taken slots shown and disabled), owner details, then a confirmation.
- A 24/7 emergency line that stays in view while scrolling, services with prices, clinic hours with today marked, and a map.

Bookings show a confirmation only; nothing is sent, because there is no clinic.

## How it's built

React components, built into a static site with [Astro](https://astro.build). The page arrives as finished HTML, so services and prices show up for search engines and link previews. Only the parts that depend on today's date or respond to taps (the first screen with its booking form, the hours table) run React in the browser.

- `src/pages/index.astro`: the page, assembled from the components
- `src/components/`: one React component per section
- `src/data/`: services and clinic hours, shared by every section that shows them
- `src/lib/slots.js`: works out the free appointment times

## Run it

Needs Node.js 22.23 or newer.

```bash
npm install
npm run dev       # http://localhost:4321, reloads as you edit
npm run build     # writes the finished site to dist/
npm run preview   # serves dist/ the way visitors get it
```

Photo credits are in the page footer and in `public/img/credits.json`. The photos are in `src/assets/img`; the build makes 640, 960 and 1280 px WebP copies of each, plus one at its own width (at most 1920 px).
