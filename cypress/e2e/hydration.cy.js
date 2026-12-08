import { delayScripts, freezeClock, hydrated, pickFirstFreeTime, confirmBooking } from '../support/helpers.js'

// Group A: what a visitor does before the page's scripts have loaded.
describe('Before the booking form is live', () => {
  beforeEach(() => {
    freezeClock('2026-12-08T08:50')
    delayScripts()
  })

  it('S01: choices and text typed before the scripts load survive and are booked', () => {
    cy.visit('/')
    cy.get('astro-island[ssr]').should('exist')
    cy.contains('#book-form .choice-item', 'Cat').click()
    cy.get('#book-form input[name="petName"]').type('Mingming')
    cy.get('#book-form select[name="service"]').select('vaccine')
    cy.get('#book-form input[name="owner"]').type('Ana Reyes')
    cy.get('#book-form input[name="phone"]').type('0917 000 1111')
    // Still before hydration, so this really is the early-typing case.
    cy.get('astro-island[ssr]').should('exist')

    hydrated()
    cy.get('#hero-slots li').should('have.length', 3)
    cy.get('#book-form input[name="petName"]').should('have.value', 'Mingming')
    cy.get('#book-form input[name="pet"][value="Cat"]').should('be.checked')
    cy.get('#book-form select[name="service"]').should('have.value', 'vaccine')
    cy.get('#book-form input[name="owner"]').should('have.value', 'Ana Reyes')
    cy.get('#book-form input[name="phone"]').should('have.value', '0917 000 1111')

    pickFirstFreeTime()
    confirmBooking()
    cy.get('#done-summary').should('contain', 'Mingming (cat) for vaccination')
  })

  it('S02: submitting before the scripts load does nothing and keeps the details out of the address', () => {
    cy.visit('/')
    cy.get('astro-island[ssr]').should('exist')
    cy.get('#book-form button[type="submit"]').should('be.disabled')
    cy.get('#book-form input[name="petName"]').type('Rex')
    cy.get('#book-form input[name="owner"]').type('Ana Cruz')
    cy.get('#book-form input[name="phone"]').type('0917 123 4567{enter}')
    cy.location('search').should('eq', '')
    cy.get('astro-island[ssr]').should('exist')

    // Once live, the button works again.
    hydrated()
    cy.get('#book-form button[type="submit"]').should('be.enabled')
    cy.location('search').should('eq', '')
  })
})
