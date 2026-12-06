# Bantay Vet (concept vet clinic site)

A concept website for a made-up two-vet clinic for dogs and cats in Quezon City. Bantay Vet is not a real clinic; the vets, address, phone number and prices are sample content. Designed and built by Jairus Leonor (whimsicalcoda) as a portfolio piece.

## What it does

- The next three free appointment times on the first screen, worked out from today's date in Philippine time. Tapping one fills in the booking form.
- A booking form: pet, service with starting price, day, time (taken slots shown and disabled), owner details, then a confirmation.
- A 24/7 emergency line that stays in view while scrolling, services with prices, clinic hours with today marked, and a map.

Bookings show a confirmation only; nothing is sent, because there is no clinic.

## Run it

Plain HTML, CSS and JavaScript, no build step. Open `index.html`, or serve the folder:

```bash
python -m http.server 8000
```

Photo credits are in the page footer and in `img/credits.json`.
