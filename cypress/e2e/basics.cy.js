import { emulateMedia } from '../support/helpers.js'

// Groups H, I and J: fonts, site basics, the map, photo credits and printing.
describe('Fonts', () => {
  it('S10: the page loads no third-party font stylesheet and preloads its own font files', () => {
    cy.request('/').its('body').then((html) => {
      expect(html).not.to.contain('fonts.googleapis.com')
      expect(html).not.to.contain('fonts.gstatic.com')
      expect(html).to.match(/<link rel="preload" href="\/_astro\/fonts\/[^"]+\.woff2" as="font" type="font\/woff2" crossorigin/)
    })
  })

  it('S10: Figtree still draws the text', () => {
    cy.visit('/')
    cy.document().its('fonts.status').should('eq', 'loaded')
    cy.document().then((doc) => {
      // The page's first font family is Figtree (Astro names it with a suffix, e.g. Figtree-671a…).
      const family = getComputedStyle(doc.body).fontFamily.split(',')[0].trim().replace(/"/g, '')
      expect(family).to.match(/^Figtree/)
      // check() is true for a family with no faces at all, so look for the loaded 800 face itself.
      const faces = [...doc.fonts].filter((f) => f.family.replace(/"/g, '') === family && f.weight === '800' && f.status === 'loaded')
      expect(faces.length, 'a loaded Figtree 800 face').to.be.at.least(1)
    })
  })
})

describe('Site basics', () => {
  it('S11: an unknown address returns a branded 404 page with a link home', () => {
    cy.request({ url: '/no-such-page', failOnStatusCode: false }).then((res) => {
      expect(res.status).to.equal(404)
      expect(res.body).to.contain('<title>Page not found · Bantay Vet (concept)</title>')
    })
    cy.visit('/no-such-page', { failOnStatusCode: false })
    cy.get('h1').should('have.text', 'Page not found')
    cy.contains('main p', "There's nothing at this address.")
    cy.contains('a', 'Go to the home page').should('have.attr', 'href', '/')
    cy.get('.concept-bar').should('be.visible')
    cy.get('.site-foot').should('exist')
  })

  it('S11: the header links on the 404 page lead back to the home page sections', () => {
    cy.visit('/no-such-page', { failOnStatusCode: false })
    cy.get('.site-head .logo').should('have.attr', 'href', '/')
    cy.contains('.site-head .btn-small', 'Book a visit').should('have.attr', 'href', '/#book')
    cy.contains('.nav a', 'Services').should('have.attr', 'href', '/#services').click()
    cy.location('pathname').should('eq', '/')
    cy.location('hash').should('eq', '#services')
    cy.get('#services').should('exist')
  })
})

describe('Map', () => {
  const MAP_LINK = 'https://www.openstreetmap.org/?mlat=14.6295&mlon=121.0360#map=17/14.6295/121.0360'

  for (const [w, h] of [[390, 844], [1440, 900]]) {
    it(`S51 S73: swipes and the mouse wheel over the map scroll the page at ${w} px`, () => {
      cy.viewport(w, h)
      cy.visit('/')
      cy.get('.map iframe').then(($frame) => {
        // Instant, so the page's smooth scrolling doesn't leave the map off screen while measuring.
        $frame[0].scrollIntoView({ block: 'center', behavior: 'instant' })
        const r = $frame[0].getBoundingClientRect()
        const hit = $frame[0].ownerDocument.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        expect(hit, 'the point over the map belongs to the page, not the embed').not.to.equal($frame[0])
        expect(hit.closest('.map'), 'still inside the map box').to.not.equal(null)
      })
    })
  }

  it('S71: a plain link under the map opens the full map', () => {
    cy.visit('/')
    cy.get('.map iframe').next('a.map-link').should('have.text', 'Open the map').and('have.attr', 'href', MAP_LINK)
  })

  it('S71: the link is still there when the map fails to load', () => {
    cy.intercept('https://www.openstreetmap.org/export/**', { forceNetworkError: true })
    cy.visit('/')
    cy.get('.map a.map-link').scrollIntoView().should('be.visible')
  })
})

describe('Photo credits', () => {
  it('S98: each CC licence name links to its licence', () => {
    cy.visit('/')
    cy.get('.credits summary').click()
    cy.get('.credits a').filter(':contains("CC BY 2.0")').should('have.length', 2).each(($a) => {
      expect($a.attr('href')).to.equal('https://creativecommons.org/licenses/by/2.0/')
    })
    cy.contains('.credits a', 'CC BY-SA 3.0').should('have.attr', 'href', 'https://creativecommons.org/licenses/by-sa/3.0/')
  })
})

describe('Printing', () => {
  afterEach(() => emulateMedia())

  it('S102: in print the emergency bar sits in place instead of following the scroll position', () => {
    // Read styles through the page's own window: the spec window's getComputedStyle can return
    // the style from before the media emulation.
    const position = ($bar) => $bar[0].ownerDocument.defaultView.getComputedStyle($bar[0]).position
    cy.visit('/')
    cy.get('.emergency').should(($bar) => expect(position($bar)).to.equal('sticky'))
    emulateMedia({ media: 'print' })
    cy.window().should((win) => expect(win.matchMedia('print').matches).to.equal(true))
    cy.get('.emergency').should(($bar) => expect(position($bar)).to.equal('static'))
  })
})
