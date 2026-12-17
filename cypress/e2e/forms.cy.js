import { openBooking, fillDetails, confirmBooking, pickFirstFreeTime } from '../support/helpers.js'

const MSG_PHONE_FORMAT = 'Please enter a mobile number, like 0917 123 4567.'

// Group F: the booking form, its messages and screen-reader names.
describe('Booking form', () => {
  it('S36: each "Next free time" button is named by the text it shows', () => {
    openBooking()
    cy.get('#hero-slots button').each(($b) => {
      expect($b.attr('aria-label'), 'no aria-label overriding the visible text').to.equal(undefined)
      // Day and time are separated by a space, so the name reads "Today 10:00 am".
      expect($b.text()).to.match(/\S \d{1,2}:\d{2} (am|pm)$/)
    })
    cy.get('#hero-slots button').first().should('have.text', 'Today 10:00 am')
  })

  it('S31: tapping a free time while the confirmation shows starts a new booking with that time', () => {
    openBooking()
    cy.get('#hero-slots button').first().click()
    fillDetails()
    confirmBooking()
    cy.get('#book-done').should('be.visible')
    cy.get('#hero-slots button').eq(2).then(($third) => {
      const [, time] = $third.text().match(/(\d{1,2}:\d{2} (?:am|pm))$/)
      cy.wrap($third).click()
      cy.get('#book-form').should('be.visible')
      cy.get('#book-form input[name="petName"]').should('be.focused').and('have.value', '')
      cy.get('#times input[name="time"]:checked').parent().should('contain', time)
    })
  })

  it('S05: a long name with no spaces wraps inside the confirmation on a 320 px phone', () => {
    cy.viewport(320, 800)
    openBooking()
    cy.get('#hero-slots button').first().click()
    fillDetails({ petName: 'Maximilianbartholomewfitzgeraldthethirdofbarkingtonshire', owner: 'Juan', phone: '09171234567' })
    confirmBooking()
    cy.get('#done-summary').should(($p) => {
      expect($p[0].getBoundingClientRect().right).to.be.at.most(320)
      expect($p.closest('.book-done')[0].getBoundingClientRect().right).to.be.at.most(320)
    })
  })

  it('S44: on a short landscape screen a free-time tap leaves Pet\'s name on screen', () => {
    cy.viewport(640, 360)
    openBooking()
    cy.get('#hero-slots button').first().click()
    cy.get('#book-form input[name="petName"]').should('be.focused').and(($input) => {
      const r = $input[0].getBoundingClientRect()
      const barBottom = $input[0].ownerDocument.querySelector('.emergency').getBoundingClientRect().bottom
      expect(r.top, 'below the sticky bar').to.be.at.least(barBottom)
      expect(r.bottom, 'above the bottom edge').to.be.at.most($input[0].ownerDocument.defaultView.innerHeight)
    })
  })

  it('S48: taken times show a not-allowed cursor, free times a pointer', () => {
    openBooking()
    cy.get('#times input[name="time"]:disabled').first().should(($i) => {
      expect(getComputedStyle($i[0]).cursor).to.equal('not-allowed')
    })
    cy.get('#times input[name="time"]:not(:disabled)').first().should(($i) => {
      expect(getComputedStyle($i[0]).cursor).to.equal('pointer')
    })
  })

  it('S07: the same error twice in a row is written to the alert again', () => {
    openBooking()
    confirmBooking()
    cy.get('#book-error').should('have.text', "Please add your pet's name.").then(($p) => {
      const first = $p[0].firstChild
      confirmBooking()
      cy.get('#book-error').should(($again) => {
        expect($again.text()).to.equal("Please add your pet's name.")
        expect($again[0].firstChild, 'a fresh node in the live region').not.to.equal(first)
      })
    })
  })

  it('S08: only the field in error is marked invalid and linked to the message', () => {
    openBooking()
    cy.get('#book-form input[name="petName"]').should('have.attr', 'aria-invalid', 'false')
    confirmBooking()
    cy.get('#book-form input[name="petName"]')
      .should('be.focused')
      .and('have.attr', 'aria-invalid', 'true')
      .and('have.attr', 'aria-describedby', 'book-error')
      .and(($i) => expect(getComputedStyle($i[0]).borderTopColor).to.equal('rgb(154, 44, 18)'))
    cy.get('#book-form input[name="owner"]').should('have.attr', 'aria-invalid', 'false').and('not.have.attr', 'aria-describedby')
    // Editing the field clears its error state.
    cy.get('#book-form input[name="petName"]').type('Rex')
    cy.get('#book-form input[name="petName"]').should('have.attr', 'aria-invalid', 'false').and('not.have.attr', 'aria-describedby')
    // A later failure moves the mark to that field.
    pickFirstFreeTime()
    cy.get('#book-form input[name="owner"]').type('Ana Cruz')
    confirmBooking()
    cy.get('#book-form input[name="phone"]').should('have.attr', 'aria-invalid', 'true').and('have.attr', 'aria-describedby', 'book-error')
  })

  describe('S09: mobile number format', () => {
    beforeEach(() => {
      openBooking()
      pickFirstFreeTime()
    })

    it('S09: text that is not a phone number is refused, with focus on the mobile field', () => {
      fillDetails({ phone: 'call me maybe' })
      confirmBooking()
      cy.get('#book-error').should('have.text', MSG_PHONE_FORMAT)
      cy.get('#book-form input[name="phone"]').should('be.focused')
      cy.get('#book-done').should('not.exist')
      cy.get('#book-form input[name="phone"]').clear().type('1')
      confirmBooking()
      cy.get('#book-error').should('have.text', MSG_PHONE_FORMAT)
    })

    it('S09: a local mobile number with spaces is accepted', () => {
      fillDetails({ phone: '0917 123 4567' })
      confirmBooking()
      cy.get('#done-summary').should('contain', '0917 123 4567')
    })

    it('S09: an international +63 number is accepted', () => {
      fillDetails({ phone: '+63 917 123 4567' })
      confirmBooking()
      cy.get('#done-summary').should('contain', '+63 917 123 4567')
    })

    it('S09: a blank mobile number still asks for it', () => {
      fillDetails({ phone: '' })
      confirmBooking()
      cy.get('#book-error').should('have.text', 'Please add your mobile number.')
    })
  })

  it('S43: the error line clears once the visitor edits the form or picks a time', () => {
    openBooking()
    confirmBooking()
    cy.get('#book-error').should('have.text', "Please add your pet's name.")
    cy.get('#book-form input[name="petName"]').type('Rex')
    cy.get('#book-error').should('have.text', '')
    confirmBooking()
    cy.get('#book-error').should('have.text', 'Please add a time.')
    cy.get('#hero-slots button').first().click()
    cy.get('#book-error').should('have.text', '')
  })
})
