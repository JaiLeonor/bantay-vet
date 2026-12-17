import { manila, hydrated, openBooking, fillDetails, confirmBooking, pickFirstFreeTime } from '../support/helpers.js'

// Group E: time and the clock. All times are Manila time.
describe('Time and the clock', () => {
  it('S42: the booking form and the hours table agree on "today" when the page loads across midnight', () => {
    // Monday 23:59:58. The hours table's script arrives after midnight.
    cy.clock(manila('2026-12-07T23:59') + 58000, ['Date']).as('clock')
    cy.intercept({ method: 'GET', pathname: /^\/_astro\/HoursTable\.[^/]+\.js$/ }, (req) => {
      req.on('response', (res) => {
        res.setDelay(3000)
      })
    })
    cy.visit('/')
    cy.get('#hero-slots li').should('have.length', 3)
    cy.get('#hero-slots button').first().should('contain', 'Tomorrow')
    cy.get('@clock').invoke('setSystemTime', manila('2026-12-08T00:00') + 2000)
    hydrated()
    cy.get('#hours tr.today th', { timeout: 15000 }).should('have.text', 'Monday (today)')
    cy.get('#hero-slots button').first().should('contain', 'Tomorrow')
  })

  it('S38: coming back to the tab after closing time refreshes the free times', () => {
    // Saturday noon: today's 1:00 pm and 1:30 pm are free; the clinic closes at 2 pm.
    openBooking('2026-12-12T12:00')
    cy.get('#hero-slots button').first().should('contain', 'Today')
    cy.get('@clock').invoke('setSystemTime', manila('2026-12-12T15:00'))
    cy.document().then((doc) => doc.dispatchEvent(new Event('visibilitychange')))
    cy.get('#hero-slots button').first().should('not.contain', 'Today')
    cy.get('#day option').first().should('not.have.text', 'Today')
  })

  it('S38: a time that has passed while the form was open is refused, and the form offers fresh times', () => {
    openBooking('2026-12-12T12:00')
    cy.get('#hero-slots button').first().should('contain', 'Today').click()
    fillDetails()
    cy.get('@clock').invoke('setSystemTime', manila('2026-12-12T15:00'))
    confirmBooking()
    cy.get('#book-error').should('have.text', 'That time has passed. Please choose another.')
    cy.get('#book-done').should('not.exist')
    cy.get('#day option').first().should('not.have.text', 'Today')
    cy.get('#times input[name="time"]:checked').should('not.exist')
    // Happy path afterwards: a fresh time books normally.
    pickFirstFreeTime()
    confirmBooking()
    cy.get('#done-summary').should('contain', 'Rex (dog)')
  })

  it('S38: "Book another visit" starts from fresh free times', () => {
    openBooking('2026-12-12T12:00')
    cy.get('#hero-slots button').first().click()
    fillDetails()
    confirmBooking()
    cy.get('#book-done').should('be.visible')
    cy.get('@clock').invoke('setSystemTime', manila('2026-12-12T15:00'))
    cy.contains('button', 'Book another visit').click()
    cy.get('#day option').first().should('not.have.text', 'Today')
  })

  it('S39: a same-day booking promises a confirmation text, not one "the day before"', () => {
    openBooking()
    cy.get('#hero-slots button').first().should('contain', 'Today').click()
    fillDetails()
    confirmBooking()
    cy.get('#done-summary')
      .should('contain', "We'll text 0917 123 4567 to confirm.")
      .and('not.contain', 'the day before')
  })

  it('S39: a booking for a later day still promises the reminder the day before', () => {
    openBooking()
    cy.get('#day').select(1)
    pickFirstFreeTime()
    fillDetails()
    confirmBooking()
    cy.get('#done-summary').should('contain', "We'll text 0917 123 4567 the day before.")
  })
})
