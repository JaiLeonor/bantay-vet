import { openBooking, contrast, emulateMedia, pickFirstFreeTime } from '../support/helpers.js'

const INK = '#0f2a2e'
// Through the page's own window, so styles reflect any emulated media (forced colours, print).
const css = ($el, prop, pseudo) => $el[0].ownerDocument.defaultView.getComputedStyle($el[0], pseudo)[prop]

// Group C: contrast and visible focus (WCAG 2.2 AA, 1.4.11 non-text contrast).
describe('Contrast and focus', () => {
  it('S04: every text field and dropdown outline reaches 3:1 against the form panel and its own fill', () => {
    openBooking()
    cy.get('#book-form').then(($form) => {
      const panel = css($form, 'backgroundColor')
      cy.get('#book-form .field input, #book-form .field select').each(($field) => {
        const border = css($field, 'borderTopColor')
        expect(contrast(border, panel), `${$field.attr('name')} border vs panel`).to.be.at.least(3)
        expect(contrast(border, css($field, 'backgroundColor')), `${$field.attr('name')} border vs fill`).to.be.at.least(3)
      })
    })
  })

  it('S34: the focus ring is visible on the skip link and the dark concept bar', () => {
    cy.visit('/')
    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.focused().should('have.class', 'skip').then(($skip) => {
      expect($skip[0].matches(':focus-visible')).to.equal(true)
      // The ring has to stay inside the skip link's own dark box, where it is measured.
      expect(parseFloat(css($skip, 'outlineOffset'))).to.be.below(0)
      expect(contrast(css($skip, 'outlineColor'), INK)).to.be.at.least(3)
    })
    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.focused().should('contain', 'Jairus Leonor').then(($a) => {
      expect($a[0].matches(':focus-visible')).to.equal(true)
      expect(contrast(css($a, 'outlineColor'), INK)).to.be.at.least(3)
    })
  })

  it('S34: the focus ring is visible in the dark footer, and still visible on the white page', () => {
    cy.visit('/')
    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.get('.site-foot a').first().focus()
    cy.focused().should('contain', 'See the code').then(($a) => {
      expect($a[0].matches(':focus-visible')).to.equal(true)
      expect(contrast(css($a, 'outlineColor'), INK)).to.be.at.least(3)
    })
    // Cypress won't .focus() a <summary>; a real Tab from the link reaches it.
    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.focused().should('match', 'summary').then(($s) => expect(contrast(css($s, 'outlineColor'), INK)).to.be.at.least(3))
    // Happy path: a link on the white page keeps the teal ring, which passes there.
    cy.get('.nav a').first().focus()
    cy.focused().then(($a) => expect(contrast(css($a, 'outlineColor'), '#ffffff')).to.be.at.least(3))
  })

  describe('S35: chosen pet and time in forced colours and in print', () => {
    afterEach(() => emulateMedia())

    it('S35: in forced colours the chosen pet and time stand out from the others', () => {
      openBooking()
      cy.contains('#book-form .choice-item', 'Cat').click()
      pickFirstFreeTime()
      emulateMedia({ features: [{ name: 'forced-colors', value: 'active' }] })
      cy.window().should((win) => expect(win.matchMedia('(forced-colors: active)').matches).to.equal(true))
      const pair = (checked, other) => {
        cy.get(checked).next('span').then(($on) => {
          cy.get(other).next('span').then(($off) => {
            expect(css($on, 'backgroundColor'), 'background').not.to.equal(css($off, 'backgroundColor'))
            expect(parseFloat(css($on, 'borderTopWidth')) - parseFloat(css($off, 'borderTopWidth')), 'border width').to.be.at.least(2)
          })
        })
      }
      pair('#book-form input[name="pet"]:checked', '#book-form input[name="pet"]:not(:checked)')
      pair('#times input[name="time"]:checked', '#times input[name="time"]:not(:checked):not(:disabled)')
    })

    it('S35: on paper (no background colours) the chosen pet still has a heavier outline', () => {
      openBooking()
      emulateMedia({ media: 'print' })
      cy.window().should((win) => expect(win.matchMedia('print').matches).to.equal(true))
      cy.get('#book-form input[name="pet"]:checked').next('span').then(($on) => {
        cy.get('#book-form input[name="pet"]:not(:checked)').next('span').then(($off) => {
          expect(parseFloat(css($on, 'borderTopWidth')) - parseFloat(css($off, 'borderTopWidth'))).to.be.at.least(2)
        })
      })
    })
  })
})
