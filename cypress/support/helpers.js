// Shared helpers for the Bantay Vet specs.

// A Manila wall-clock time as a timestamp: manila('2026-12-08T08:50') is 8:50 am in Quezon City.
export const manila = (local) => new Date(`${local}:00+08:00`).getTime()

// Freeze only Date, so the page's own timers (Astro hydration, React effects) keep running.
// Aliased as @clock; after a reload, move it on with cy.get('@clock').invoke('setSystemTime', ...).
export function freezeClock(local) {
  return cy.clock(manila(local), ['Date']).as('clock')
}

// Wait until every Astro island on the page has hydrated.
export function hydrated() {
  cy.get('astro-island[ssr]', { timeout: 20000 }).should('not.exist')
}

// Open the page at a fixed Manila time and wait for the free times to appear.
// Tuesday 2026-12-08 08:50: today's first slot is 10:00 am, and some slots are taken.
export function openBooking(local = '2026-12-08T08:50') {
  freezeClock(local)
  cy.visit('/')
  hydrated()
  cy.get('#hero-slots li').should('have.length', 3)
}

// Hold every island's JavaScript for a while, so the page stays server-rendered HTML.
export function delayScripts(ms = 8000) {
  cy.intercept({ method: 'GET', pathname: /^\/_astro\/.+\.js$/ }, (req) => {
    req.on('response', (res) => {
      res.setDelay(ms)
    })
  })
}

// Pick the first free time on the chosen day.
export function pickFirstFreeTime() {
  cy.get('#times input[name="time"]:not(:disabled)').first().check({ force: true })
}

export function fillDetails({ petName = 'Rex', owner = 'Ana Cruz', phone = '0917 123 4567' } = {}) {
  if (petName) cy.get('#book-form input[name="petName"]').clear().type(petName)
  if (owner) cy.get('#book-form input[name="owner"]').clear().type(owner)
  if (phone) cy.get('#book-form input[name="phone"]').clear().type(phone)
}

export const confirmBooking = () => cy.contains('#book-form button[type="submit"]', 'Confirm booking').click()

// WCAG 2 contrast ratio between two CSS colours given as rgb()/rgba() strings or #rrggbb.
export function parseColor(c) {
  if (c.startsWith('#')) return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
  return c.match(/[\d.]+/g).slice(0, 3).map(Number)
}
function luminance(c) {
  const [r, g, b] = parseColor(c).map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

// Emulate a CSS media type or feature through the Chrome DevTools protocol (Electron and Chrome only).
// Sent inside cy.then so it runs in command order, not at the moment the test body is queued.
export function emulateMedia({ media = '', features = [] } = {}) {
  return cy.then(() =>
    Cypress.automation('remote:debugger:protocol', {
      command: 'Emulation.setEmulatedMedia',
      params: { media, features },
    }),
  )
}
