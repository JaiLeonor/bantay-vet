// Group B: photos keep their intended shape.
const ratio = ($img) => {
  const r = $img[0].getBoundingClientRect()
  return r.height / r.width
}

describe('Photos', () => {
  it('S32: services and vets photos keep their shape on desktop', () => {
    cy.viewport(1440, 900)
    cy.visit('/')
    cy.get('.services-pic img').should(($img) => expect(ratio($img)).to.be.closeTo(5 / 4, 0.02))
    cy.get('.vet-pic img').should(($img) => expect(ratio($img)).to.be.closeTo(3 / 4, 0.02))
  })

  it('S32: services and vets photos keep their shape on a phone', () => {
    cy.viewport(390, 844)
    cy.visit('/')
    cy.get('.services-pic img').should(($img) => expect(ratio($img)).to.be.closeTo(10 / 16, 0.02))
    cy.get('.vet-pic img').should(($img) => expect(ratio($img)).to.be.closeTo(3 / 4, 0.02))
  })

  it('S32: the hero photo is unchanged (fills its half on desktop)', () => {
    cy.viewport(1440, 900)
    cy.visit('/')
    cy.get('.hero-pic img').should(($img) => {
      const fig = $img[0].parentElement.getBoundingClientRect()
      expect($img[0].getBoundingClientRect().height).to.be.closeTo(fig.height, 1)
    })
  })
})
