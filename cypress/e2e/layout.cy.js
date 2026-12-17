import { freezeClock, hydrated, openBooking } from '../support/helpers.js'

const rect = ($el) => $el[0].getBoundingClientRect()

// Group G: small screens, zoom and links.
describe('Layout', () => {
  it('S33: on a 320 px phone every booking field fits inside the form panel', () => {
    cy.viewport(320, 568)
    openBooking()
    cy.get('#book-form').then(($form) => {
      const inner = rect($form).right - parseFloat(getComputedStyle($form[0]).paddingRight)
      cy.get('#book-form .field select, #book-form .field input, #book-form .choice-row, #book-form button[type="submit"]').each(($el) => {
        expect(rect($el).right, $el.attr('name') || $el.attr('class') || $el.text()).to.be.at.most(inner + 0.5)
      })
    })
  })

  it('S33: with WCAG text spacing at 360 px the fields still fit', () => {
    cy.viewport(360, 800)
    openBooking()
    cy.document().then((doc) => {
      const style = doc.createElement('style')
      style.textContent = '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }'
      doc.head.append(style)
    })
    cy.get('#book-form').then(($form) => {
      const inner = rect($form).right - parseFloat(getComputedStyle($form[0]).paddingRight)
      cy.get('#book-form .field select, #book-form .field input').each(($el) => {
        expect(rect($el).right, $el.attr('name')).to.be.at.most(inner + 0.5)
      })
    })
  })

  it('S45: on narrow screens a field scrolled to the top edge is not hidden under the emergency bar', () => {
    for (const [w, h] of [[320, 256], [390, 844]]) {
      cy.viewport(w, h)
      openBooking()
      cy.get('#book-form input[name="owner"]').then(($input) => {
        $input[0].scrollIntoView({ block: 'start', behavior: 'instant' })
        const barBottom = rect(Cypress.$('.emergency', $input[0].ownerDocument)).bottom
        const label = $input[0].previousElementSibling
        expect(rect($input).top - 6, `field and focus ring at ${w}px`).to.be.at.least(barBottom)
        expect(label.getBoundingClientRect().top, `label at ${w}px`).to.be.at.least(barBottom)
      })
    }
  })

  it('S46: clinic hours stay on one line at 320 px, including today\'s bold row', () => {
    cy.viewport(320, 700)
    // Wednesday: the bold "Wednesday (today)" makes the day column widest.
    freezeClock('2026-12-09T10:00')
    cy.visit('/')
    hydrated()
    cy.get('#hours tr.today').should('contain', 'Wednesday')
    cy.get('#hours td').each(($td) => {
      const range = $td[0].ownerDocument.createRange()
      range.selectNodeContents($td[0])
      expect(range.getClientRects().length, $td.text()).to.equal(1)
    })
  })

  it('S47: between 521 and 600 px the header stays on one row', () => {
    for (const w of [521, 560, 600]) {
      cy.viewport(w, 900)
      cy.visit('/')
      cy.get('.site-head').should(($h) => expect(rect($h).height, `header at ${w}px`).to.be.below(100))
    }
    // Wider screens still show the header button on the same row.
    cy.viewport(700, 900)
    cy.visit('/')
    cy.get('.site-head .btn-small').should('be.visible')
    cy.get('.site-head').should(($h) => expect(rect($h).height).to.be.below(100))
  })

  it('S13: the logo goes back to the very top, with the concept bar and menu showing', () => {
    cy.visit('/')
    cy.scrollTo('bottom')
    cy.get('.site-head .logo').click()
    cy.window().its('scrollY', { timeout: 8000 }).should('eq', 0)
    cy.get('.concept-bar').should(($bar) => expect(rect($bar).top).to.equal(0))
  })

  it('S12: "Photo credits" shows a disclosure marker and keeps a 44 px tap height', () => {
    cy.visit('/')
    cy.get('.credits summary').should(($s) => {
      expect(getComputedStyle($s[0]).display).to.equal('list-item')
      expect(rect($s).height).to.be.at.least(44)
    })
  })

  // The section should stop at the page's scroll padding (72 px, or 112 px at 520 px and below).
  const padding = ($s) => parseFloat($s[0].ownerDocument.defaultView.getComputedStyle($s[0].ownerDocument.documentElement).scrollPaddingTop)

  it('S30: opening /#find directly lands on the section once the free times appear', () => {
    cy.viewport(390, 844)
    freezeClock('2026-12-08T08:50')
    cy.visit('/#find')
    cy.get('#hero-slots li').should('have.length', 3)
    cy.get('#find', { timeout: 8000 }).should(($s) => expect(rect($s).top).to.be.closeTo(padding($s), 6))
  })

  it('S30: opening /#vets directly on desktop lands on the section', () => {
    cy.viewport(1280, 800)
    freezeClock('2026-12-08T08:50')
    cy.visit('/#vets')
    cy.get('#hero-slots li').should('have.length', 3)
    cy.get('#vets', { timeout: 8000 }).should(($s) => expect(rect($s).top).to.be.closeTo(padding($s), 6))
  })
})
