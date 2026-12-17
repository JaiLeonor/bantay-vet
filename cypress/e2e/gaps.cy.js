import { emulateMedia, openBooking } from '../support/helpers.js'

// Gaps marked "fix" on 2026-12-08: S14 text size, S03 photo sizes, S49 wide screens, S52 icon files,
// gap 2 (the send button before the form is live). Later the same day: N1 (JavaScript off), N2 (high contrast),
// N4 (one left edge on wide screens), N5 (a 960 px photo copy).

const rect = (el) => el.getBoundingClientRect()

// Change the browser's default text size (Settings > Appearance > Font size) through the DevTools protocol.
// Sent inside cy.then so it runs in command order.
const setTextSize = (standard) =>
  cy.then(() =>
    Cypress.automation('remote:debugger:protocol', {
      command: 'Page.setFontSizes',
      params: { fontSizes: { standard } },
    }),
  )

describe('S14: text follows the browser text size', () => {
  beforeEach(() => setTextSize(16))
  afterEach(() => setTextSize(16))

  const TEXT = {
    'body text': 'body',
    'hero text': '.hero .lead',
    'field label': '#book-form label.field > span',
    'group label': '#book-form .choice legend',
    'text field': '#book-form input[name="petName"]',
    'drop-down': '#book-form select[name="service"]',
    'Confirm booking': '#book-form button[type="submit"]',
  }
  const fontSizes = () =>
    cy.document().then((doc) => {
      const sizes = {}
      for (const [name, selector] of Object.entries(TEXT)) {
        sizes[name] = parseFloat(doc.defaultView.getComputedStyle(doc.querySelector(selector)).fontSize)
      }
      return sizes
    })

  it('S14: at a 24 px browser text size, body text, labels, fields and the button are 1.5 times bigger', () => {
    cy.viewport(1440, 900)
    openBooking()
    fontSizes().then((normal) => {
      setTextSize(24)
      openBooking()
      fontSizes().then((large) => {
        for (const name of Object.keys(TEXT)) {
          expect(large[name], `${name} (${normal[name]} px at 16 px)`).to.be.closeTo(normal[name] * 1.5, 0.05)
        }
      })
    })
  })

  // 360 is a common Android width; in Electron each width also loses 15 px to the scrollbar.
  it('S14: at a 24 px browser text size nothing runs past the right edge at 360, 390, 768 and 1440 px', () => {
    setTextSize(24)
    for (const w of [360, 390, 768, 1440]) {
      cy.viewport(w, 900)
      openBooking()
      cy.document().then((doc) => {
        const edge = doc.documentElement.clientWidth
        expect(doc.documentElement.scrollWidth, `page width at ${w}px`).to.be.at.most(edge)
        // body clips sideways overflow, so also look for anything drawn past the edge.
        const over = [...doc.body.querySelectorAll('*')]
          .filter((el) => !el.closest('.sr-only'))
          .filter((el) => {
            const r = rect(el)
            return r.width > 0 && r.height > 0 && r.right > edge + 0.5
          })
          .map((el) => `${el.tagName.toLowerCase()}${el.className ? `.${el.className}` : ''}`)
        expect(over, `drawn past the right edge at ${w}px`).to.deep.equal([])
      })
    }
  })
})

describe('S03: photos come in sizes that fit the screen', () => {
  const PHOTOS = {
    '.hero-pic img': 'A German Shepherd puppy standing at the front of a small boat',
    '.services-pic img': 'A tabby cat mid-yawn, showing its teeth',
    '.vet-pic img': 'A silver tabby cat with amber eyes lying on a brick path',
  }
  // The files listed in an image's srcset, as absolute URLs with their widths.
  const candidates = (img) =>
    (img.getAttribute('srcset') || '')
      .split(',')
      .filter((c) => c.trim())
      .map((c) => {
        const [url, w] = c.trim().split(/\s+/)
        return { url: new URL(url, img.baseURI).href, w: parseInt(w, 10) }
      })
  // The slot width the browser works out from the image's sizes attribute.
  const slotWidth = (img) => {
    const doc = img.ownerDocument
    for (const part of (img.getAttribute('sizes') || '').split(',').map((s) => s.trim())) {
      const m = part.match(/^(\(.+\))\s+(\S.*)$/)
      const [condition, length] = m ? [m[1], m[2]] : [null, part]
      if (condition && !doc.defaultView.matchMedia(condition).matches) continue
      const probe = doc.createElement('div')
      probe.style.cssText = `position: absolute; visibility: hidden; width: ${length}`
      doc.body.append(probe)
      const width = rect(probe).width
      probe.remove()
      return width
    }
    return NaN
  }

  // 960 (N5): a 412 px phone at 1.75x needs about 720 px, so it no longer has to take the 1280 copy.
  it('S03: every photo offers 640, 960 and 1280 px wide versions, none wider than the original', () => {
    cy.visit('/')
    for (const selector of Object.keys(PHOTOS)) {
      cy.get(selector).should(($img) => {
        const original = Number($img.attr('width'))
        expect(candidates($img[0]).map((c) => c.w), selector).to.include.members([640, 960, 1280].filter((w) => w <= original))
      })
    }
  })

  it('S03: on a 390 px phone each photo loads a webp file no wider than 1280 px', () => {
    cy.viewport(390, 844)
    cy.visit('/')
    for (const selector of Object.keys(PHOTOS)) {
      cy.get(selector).then(($img) => $img[0].scrollIntoView({ block: 'center', behavior: 'instant' }))
      cy.get(selector, { timeout: 10000 }).should(($img) => {
        const img = $img[0]
        expect(img.complete && img.naturalWidth > 0, `${selector} has loaded`).to.equal(true)
        const chosen = candidates(img).find((c) => c.url === img.currentSrc)
        expect(chosen, `${selector} shows ${img.currentSrc}, one of its srcset files`).to.exist
        expect(chosen.url, selector).to.match(/\.webp$/)
        expect(chosen.w, selector).to.be.at.most(1280)
      })
    }
  })

  it('S03: every resized photo file is served as webp', () => {
    cy.visit('/')
    for (const selector of Object.keys(PHOTOS)) {
      cy.get(selector).then(($img) => {
        const files = candidates($img[0])
        expect(files.length, `${selector} srcset files`).to.be.at.least(2)
        for (const { url } of files) {
          cy.request(url).then((res) => {
            expect(res.status, url).to.equal(200)
            expect(res.headers['content-type'], url).to.match(/^image\/webp/)
          })
        }
      })
    }
  })

  it('S03: each photo\'s sizes matches the width it is shown at (390, 768 and 1440 px)', () => {
    for (const [w, h] of [[390, 844], [768, 1024], [1440, 900]]) {
      cy.viewport(w, h)
      cy.visit('/')
      for (const selector of Object.keys(PHOTOS)) {
        cy.get(selector).should(($img) => {
          const shown = rect($img[0]).width
          const slot = slotWidth($img[0])
          // Never smaller than the photo really is (blurry); at most 10% bigger (the scrollbar, rounding).
          expect(slot, `${selector} sizes at ${w}px (shown ${shown} px)`).to.be.within(shown - 1, shown * 1.1)
        })
      }
    }
  })

  it('S03: the hero photo loads first, the others wait until scrolled to, and no full-size JPEG is preloaded', () => {
    cy.visit('/')
    cy.get('.hero-pic img').should(($img) => {
      expect($img).to.have.attr('fetchpriority', 'high')
      expect($img.attr('loading'), 'hero loading').not.to.equal('lazy')
    })
    cy.get('.services-pic img, .vet-pic img').each(($img) => expect($img).to.have.attr('loading', 'lazy'))
    cy.document().then((doc) => {
      for (const link of doc.querySelectorAll('link[rel="preload"][as="image"]')) {
        expect(link.getAttribute('href') || '', 'preloaded image').not.to.match(/\.jpe?g$/)
      }
    })
  })

  it('S03: photo descriptions are unchanged', () => {
    cy.visit('/')
    for (const [selector, alt] of Object.entries(PHOTOS)) {
      cy.get(selector).should('have.attr', 'alt', alt)
    }
  })
})

describe('S49: sections stop growing on very wide screens', () => {
  const measure = (doc) => {
    const text = rect(doc.querySelector('.services-text'))
    const pic = rect(doc.querySelector('.services-pic'))
    return {
      edge: doc.documentElement.clientWidth,
      left: text.left,
      right: pic.right,
      width: pic.right - text.left,
      list: rect(doc.querySelector('#price-list')).width,
    }
  }

  it('S49: on a 2560 px screen services and prices sit in a centred block no wider than on a 1440 px screen', () => {
    cy.viewport(1440, 900)
    cy.visit('/')
    cy.document().then(measure).then((at1440) => {
      cy.viewport(2560, 1440)
      cy.document().should((doc) => {
        const m = measure(doc)
        expect(m.list, 'price list width').to.be.at.most(1280)
        // + 16: the 1440 px measurement loses the 15 px scrollbar.
        expect(m.width, `services block width (${at1440.width} px at 1440)`).to.be.at.most(at1440.width + 16)
        expect(m.left, 'gap on the left vs the right').to.be.closeTo(m.edge - m.right, 2)
      })
    })
  })

  it('S49: on a 1440 px screen the price list is as wide as with the old full-width rule', () => {
    cy.viewport(1440, 900)
    cy.visit('/')
    cy.get('#price-list').then(($list) => {
      const doc = $list[0].ownerDocument
      const now = rect($list[0]).width
      // Put the old rule back for a moment to read the width it gave.
      const old = doc.createElement('style')
      old.textContent = 'section:not(.hero) { padding-inline: var(--m) !important; }'
      doc.head.append(old)
      const before = rect($list[0]).width
      old.remove()
      expect(now, `price list width (old rule: ${before} px)`).to.be.closeTo(before, 0.5)
    })
  })

  it('S49: the hero still runs edge to edge on a 2560 px screen', () => {
    cy.viewport(2560, 1440)
    cy.visit('/')
    cy.get('.hero').should(($hero) => {
      const edge = $hero[0].ownerDocument.documentElement.clientWidth
      expect(rect($hero[0]).left).to.equal(0)
      expect(rect($hero[0]).width).to.be.closeTo(edge, 0.5)
      expect(rect($hero[0].querySelector('.hero-pic img')).right).to.be.closeTo(edge, 0.5)
    })
  })
})

describe('N4: on very wide screens the header, hero, sections and footer share one left edge', () => {
  const lefts = (doc) => ({
    'header logo': rect(doc.querySelector('.site-head .logo')).left,
    'hero heading': rect(doc.querySelector('.hero h1')).left,
    'section heading': rect(doc.querySelector('#services-h')).left,
    'footer logo': rect(doc.querySelector('.site-foot .logo')).left,
    // These two centre their text, so check the space they keep at the side instead.
    'concept bar side space': parseFloat(doc.defaultView.getComputedStyle(doc.querySelector('.concept-bar')).paddingLeft),
    'emergency bar side space': parseFloat(doc.defaultView.getComputedStyle(doc.querySelector('.emergency')).paddingLeft),
  })

  it('N4: at 2560 px they all start where the sections\' 1,328 px column starts', () => {
    cy.viewport(2560, 1440)
    cy.visit('/')
    cy.document().should((doc) => {
      const edge = (doc.documentElement.clientWidth - 1328) / 2
      for (const [name, left] of Object.entries(lefts(doc))) expect(left, `${name} (column starts at ${edge})`).to.be.closeTo(edge, 0.5)
    })
  })

  it('N4: at 1440 px they all stay 56 px from the left, as before', () => {
    cy.viewport(1440, 900)
    cy.visit('/')
    cy.document().should((doc) => {
      for (const [name, left] of Object.entries(lefts(doc))) expect(left, name).to.be.closeTo(56, 0.5)
    })
  })
})

describe('S52: real icon files', () => {
  const ICONS = [
    ['/favicon.svg', /^image\/svg\+xml/],
    ['/favicon.ico', /^image\//],
    ['/apple-touch-icon.png', /^image\/png/],
  ]

  it('S52: the icon files are served as images', () => {
    for (const [path, type] of ICONS) {
      cy.request({ url: path, failOnStatusCode: false }).then((res) => {
        expect(res.status, path).to.equal(200)
        expect(res.headers['content-type'], path).to.match(type)
      })
    }
  })

  it('S52: the page links the .ico, the .svg and the home screen icon, in that order, and no inline icon', () => {
    cy.visit('/')
    cy.document().then((doc) => {
      const links = [...doc.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]')].map((l) => [
        l.getAttribute('rel'),
        l.getAttribute('href'),
        l.getAttribute('sizes'),
        l.getAttribute('type'),
      ])
      expect(links).to.deep.equal([
        ['icon', '/favicon.ico', '48x48', null],
        ['icon', '/favicon.svg', null, 'image/svg+xml'],
        ['apple-touch-icon', '/apple-touch-icon.png', null, null],
      ])
      expect(doc.querySelectorAll('link[href^="data:"]').length, 'inline data: links').to.equal(0)
      expect([...doc.head.children].filter((el) => el.matches('link[rel~="icon"], link[rel="apple-touch-icon"]')).length, 'icon links in the head').to.equal(3)
    })
  })

  it('S52: the home screen icon is a 180 px square with no see-through corner', () => {
    cy.visit('/')
    cy.document()
      .then(
        (doc) =>
          new Cypress.Promise((resolve, reject) => {
            const img = new doc.defaultView.Image()
            img.onload = () => resolve(img)
            img.onerror = () => reject(new Error('/apple-touch-icon.png did not load'))
            img.src = '/apple-touch-icon.png'
          }),
      )
      // Cypress yields a DOM element wrapped in jQuery.
      .then(($img) => {
        const img = $img[0]
        expect([img.naturalWidth, img.naturalHeight], 'size').to.deep.equal([180, 180])
        const canvas = img.ownerDocument.createElement('canvas')
        canvas.width = 180
        canvas.height = 180
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0)
        expect(ctx.getImageData(0, 0, 1, 1).data[3], 'top-left pixel alpha').to.equal(255)
      })
  })
})

describe('Gap 2: the send button reads as "loading" until the booking form is live', () => {
  const debug = (command, params = {}) => Cypress.automation('remote:debugger:protocol', { command, params })
  // A cached script never reaches cy.intercept, so clear and turn off the cache first (and back on after).
  const cache = (on) =>
    cy.then(async () => {
      await debug('Network.enable')
      if (!on) await debug('Network.clearBrowserCache')
      await debug('Network.setCacheDisabled', { cacheDisabled: !on })
    })
  const blockScripts = () => {
    cache(false)
    cy.intercept({ method: 'GET', pathname: /^\/_astro\/.+\.js$/ }, { forceNetworkError: true }).as('scripts')
    cy.visit('/')
    // The block really held: the island's script went to the network and failed, and nothing hydrated.
    cy.wait('@scripts')
    cy.get('astro-island[ssr]').should('exist')
  }
  const styles = ($button) => {
    const win = $button[0].ownerDocument.defaultView
    return { button: win.getComputedStyle($button[0]), ring: win.getComputedStyle($button[0], '::before') }
  }
  // Moves the real pointer to a point in the page (mapped to the runner window, which may scale it).
  const realHover = (win, x, y) => {
    const frame = win.frameElement || [...window.top.document.querySelectorAll('iframe')].find((f) => f.contentWindow === win)
    const r = frame.getBoundingClientRect()
    const scale = r.width / win.innerWidth
    return debug('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.left + x * scale, y: r.top + y * scale })
  }
  const button = () => cy.contains('#book-form button[type="submit"]', 'Confirm booking')

  afterEach(() => {
    cache(true)
    emulateMedia()
  })

  it('gap 2: with the scripts blocked, Confirm booking is dimmed, shows a turning ring and a progress cursor', () => {
    blockScripts()
    button().should(($button) => {
      const { button, ring } = styles($button)
      expect($button[0].disabled, 'disabled').to.equal(true)
      expect(button.opacity, 'opacity').to.equal('0.6')
      expect(button.cursor, 'cursor').to.equal('progress')
      expect(ring.content, 'ring').not.to.equal('none')
      expect(ring.animationName, 'ring animation').to.equal('btn-spin')
    })
  })

  it("gap 2: hovering the waiting button doesn't darken it the way it darkens a working one", () => {
    blockScripts()
    button().then(($button) => {
      $button[0].scrollIntoView({ behavior: 'instant', block: 'center' })
      const r = $button[0].getBoundingClientRect()
      return realHover($button[0].ownerDocument.defaultView, r.left + r.width / 2, r.top + r.height / 2)
    })
    button().should(($button) => {
      const doc = $button[0].ownerDocument
      // --acc as the browser computes it, read from the page rather than copied from the CSS.
      const probe = doc.body.appendChild(doc.createElement('i'))
      probe.style.color = 'var(--acc)'
      const acc = doc.defaultView.getComputedStyle(probe).color
      probe.remove()
      expect($button[0].matches(':hover'), 'pointer is over it').to.equal(true)
      // The colour fades over 0.2 s: read it (which starts any fade), wait until no fade is running,
      // then compare, so a fade that hasn't started yet can't pass.
      const bg = styles($button).button.backgroundColor
      expect($button[0].getAnimations().length, 'colour change finished').to.equal(0)
      expect(bg, 'colour on hover').to.equal(acc)
    })
    cy.window().then((win) => realHover(win, 0, 0))
  })

  // A still ring reads as broken; a slow one still says "loading" (MWG spinner guide: slow down, don't stop).
  it('gap 2: with reduced motion the ring still turns, but slowly (one turn in 6 s instead of 0.8 s)', () => {
    blockScripts()
    button().should(($button) => expect(styles($button).ring.animationDuration, 'ring speed normally').to.equal('0.8s'))
    emulateMedia({ features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    button().should(($button) => {
      const { ring } = styles($button)
      expect(ring.content, 'ring').not.to.equal('none')
      expect(ring.animationName, 'ring animation').to.equal('btn-spin')
      expect(ring.animationDuration, 'ring speed with reduced motion').to.equal('6s')
    })
  })

  // In Windows high contrast every border takes the same colour, so the ring became a closed "O".
  it('N2: in high contrast mode the ring keeps its gap, so it still reads as "loading"', () => {
    emulateMedia({ features: [{ name: 'forced-colors', value: 'active' }] })
    blockScripts()
    button().should(($button) => {
      const { ring } = styles($button)
      expect(ring.content, 'ring').not.to.equal('none')
      expect(ring.forcedColorAdjust, 'ring colours left alone').to.equal('none')
      expect(ring.borderRightColor, 'the gap').to.equal('rgba(0, 0, 0, 0)')
      expect(ring.borderTopColor, 'the ring itself').not.to.equal('rgba(0, 0, 0, 0)')
    })
  })

  const NOSCRIPT_CSS = 'html.btn:disabled,html.btn:disabled:hover{cursor:not-allowed;}.btn:disabled::before{display:none;}'
  const squash = (css) => css.replace(/\s+/g, '')

  it('N1: the page carries a scripts-off style that hides the ring, and a note in the booking form', () => {
    cy.request('/').then(({ body }) => {
      // DOMParser runs no scripts, so it reads <noscript> the way a browser with JavaScript off does.
      const doc = new DOMParser().parseFromString(body, 'text/html')
      const styles = [...doc.querySelectorAll('head > noscript > style')]
      expect(styles.map((s) => squash(s.textContent)), 'scripts-off style in the head').to.deep.equal([NOSCRIPT_CSS])
      const notes = [...doc.querySelectorAll('#book-form noscript')].map((n) => n.textContent.trim())
      expect(notes, 'note in the booking form').to.deep.equal(['Booking online needs JavaScript turned on.'])
    })
  })

  it('N1: with that style in place, the waiting button shows no ring and a "not allowed" cursor, hovered too', () => {
    blockScripts()
    // With JavaScript on, the head's <noscript> holds its style as plain text. Put it into effect at the
    // same spot, so it meets the page's own stylesheet in the same order as with JavaScript off.
    cy.document().then((doc) => {
      const noscript = doc.querySelector('head > noscript')
      expect(noscript !== null, 'head noscript').to.equal(true)
      const style = doc.createElement('style')
      style.textContent = new DOMParser().parseFromString(noscript.textContent, 'text/html').querySelector('style').textContent
      noscript.after(style)
    })
    button().should(($button) => {
      const { button, ring } = styles($button)
      expect($button[0].disabled, 'disabled').to.equal(true)
      expect(ring.display, 'ring').to.equal('none')
      expect(button.cursor, 'cursor').to.equal('not-allowed')
    })
    button().then(($button) => {
      $button[0].scrollIntoView({ behavior: 'instant', block: 'center' })
      const r = $button[0].getBoundingClientRect()
      return realHover($button[0].ownerDocument.defaultView, r.left + r.width / 2, r.top + r.height / 2)
    })
    button().should(($button) => {
      expect($button[0].matches(':hover'), 'pointer is over it').to.equal(true)
      expect(styles($button).button.cursor, 'cursor when hovered').to.equal('not-allowed')
    })
    cy.window().then((win) => realHover(win, 0, 0))
  })

  it('gap 2: once the form is live, the button is fully opaque with no ring', () => {
    openBooking()
    button().should(($button) => {
      const { button, ring } = styles($button)
      expect($button[0].disabled, 'disabled').to.equal(false)
      expect(button.opacity, 'opacity').to.equal('1')
      expect(ring.content, 'ring').to.equal('none')
    })
  })
})
