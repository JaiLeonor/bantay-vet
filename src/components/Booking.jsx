import { useEffect, useMemo, useRef, useState } from 'react'
import { SERVICES } from '../data/services.js'
import { label, peso } from '../lib/format.js'
import { manilaNow, useManilaToday } from '../lib/manila.js'
import { dayName, upcomingDays } from '../lib/slots.js'

// day holds the chosen date ("2026-12-08"); empty means the first day that has a free time.
const EMPTY_FORM = { pet: 'Dog', petName: '', service: SERVICES[0].id, day: '', time: '', owner: '', phone: '' }

// Days are looked up by their date, not their place in the list, because the list moves on as time passes.
const dayKey = (entry) => entry.d.toISOString().slice(0, 10)

// The first screen and the booking form. They live in one component because tapping one of the
// "next free times" on the first screen fills in the form. photo: the hero photo's files from src/lib/photos.js.
export default function Booking({ photo }) {
  // Upcoming days with a free time. null until worked out in the browser: free times depend on
  // today's date, so they must never be baked in at build time. They refresh as the clock moves on.
  const today = useManilaToday()
  const days = useMemo(() => (today ? upcomingDays(today) : null), [today])
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [badField, setBadField] = useState(null)
  const [tries, setTries] = useState(0)
  const [booked, setBooked] = useState(null)

  const bookRef = useRef(null)
  const formRef = useRef(null)
  const petNameRef = useRef(null)
  const doneRef = useRef(null)
  const pending = useRef(null)
  const scrolledToHash = useRef(false)

  // Keep anything typed or chosen before the page's script started.
  useEffect(() => {
    const data = new FormData(formRef.current)
    const typed = {}
    for (const field of ['pet', 'petName', 'service', 'owner', 'phone']) {
      const value = data.get(field)
      if (typeof value === 'string') typed[field] = value
    }
    setForm((f) => ({ ...f, ...typed }))
  }, [])

  // When the free times refresh, drop a day or time that is no longer free.
  useEffect(() => {
    if (!days) return
    setForm((f) => {
      const entry = days.find((e) => dayKey(e) === f.day)
      if (f.day && !entry) return { ...f, day: '', time: '' }
      const slots = (entry ?? days[0])?.slots ?? []
      if (f.time && !slots.some((s) => s.free && String(s.mins) === f.time)) return { ...f, time: '' }
      return f
    })
  }, [days])

  // A link straight to a section (/#find) lands short, because the free times fill in above it after load.
  // Scroll to it again once they are in.
  useEffect(() => {
    if (!days || scrolledToHash.current) return
    scrolledToHash.current = true
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (id) document.getElementById(id)?.scrollIntoView()
  }, [days])

  // Move focus to the confirmation once it shows, and back to the form after "book another visit"
  // or a free-time tap from the first screen.
  useEffect(() => {
    if (booked) {
      doneRef.current.focus()
    } else if (pending.current === 'pick') {
      pending.current = null
      showPetName()
    } else if (pending.current === 'again') {
      pending.current = null
      petNameRef.current.focus()
    }
  }, [booked])

  // After a failed confirm, put focus on the field that needs attention.
  useEffect(() => {
    if (tries) formRef.current?.querySelector(`[name="${badField}"]:not(:disabled)`)?.focus()
  }, [tries])

  const day = days?.find((entry) => dayKey(entry) === form.day) ?? days?.[0]

  function fail(message, field) {
    setError(message)
    setBadField(field)
    setTries((n) => n + 1)
  }

  function clearError() {
    setError('')
    setBadField(null)
  }

  const update = (field) => (e) => {
    clearError()
    setForm((f) => ({ ...f, [field]: e.target.value }))
  }

  // Each field in error is marked invalid and linked to the message.
  const errorProps = (field) => ({
    'aria-invalid': badField === field,
    'aria-describedby': badField === field ? 'book-error' : undefined,
  })

  // The first three free times across the coming days.
  const nextFree = (days ?? [])
    .flatMap((entry) => entry.slots.filter((s) => s.free).map((slot) => ({ entry, slot })))
    .slice(0, 3)

  // Scroll so the section top shows, or further down when needed to bring Pet's name fully on screen,
  // then focus it without scrolling again.
  function showPetName() {
    const field = petNameRef.current
    if (!field) return
    const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
    const pageTop = (el) => el.getBoundingClientRect().top + window.scrollY
    const top = Math.max(pageTop(bookRef.current) - pad, pageTop(field) + field.offsetHeight + 24 - window.innerHeight)
    window.scrollTo({ top })
    field.focus({ preventScroll: true })
  }

  function pickFreeTime({ entry, slot }) {
    const pick = { day: dayKey(entry), time: String(slot.mins) }
    clearError()
    if (booked) {
      // A booking is showing: start a new one with this time.
      setForm({ ...EMPTY_FORM, ...pick })
      pending.current = 'pick'
      setBooked(null)
    } else {
      setForm((f) => ({ ...f, ...pick }))
      showPetName()
    }
  }

  function confirm(e) {
    e.preventDefault()
    const missing = [
      ['petName', "your pet's name"],
      ['time', 'a time'],
      ['owner', 'your name'],
      ['phone', 'your mobile number'],
    ].find(([field]) => !form[field].trim())
    if (missing) {
      fail(`Please add ${missing[1]}.`, missing[0])
      return
    }
    const digits = form.phone.replace(/[\s().-]/g, '')
    if (!/^\+?\d{10,13}$/.test(digits)) {
      fail('Please enter a mobile number, like 0917 123 4567.', 'phone')
      return
    }
    // Check the time again: the page may have been open for a while.
    const fresh = upcomingDays(manilaNow())
    const chosen = day && fresh.find((entry) => dayKey(entry) === dayKey(day))
    if (!chosen?.slots.some((s) => s.free && s.mins === Number(form.time))) {
      setForm((f) => ({ ...f, day: chosen ? f.day : '', time: '' }))
      fail('That time has passed. Please choose another.', 'time')
      return
    }
    clearError()
    const service = SERVICES.find((s) => s.id === form.service)
    const when = chosen.i < 2 ? dayName(chosen).toLowerCase() : `on ${dayName(chosen)}`
    // A same-day booking can't get a reminder the day before.
    const reminder = chosen.i === 0 ? 'to confirm' : 'the day before'
    setBooked(
      `${form.petName.trim()} (${form.pet.toLowerCase()}) for ${service.name.toLowerCase()}, ${when} at ${label(Number(form.time))}. ` +
        `We'll text ${form.phone.trim()} ${reminder}.`,
    )
  }

  function bookAgain() {
    manilaNow()
    setForm(EMPTY_FORM)
    pending.current = 'again'
    setBooked(null)
  }

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>Gentle care for dogs and cats.</h1>
          <p className="lead">Check-ups, vaccines and surgery in Quezon City. Book online in under a minute.</p>
          <a className="btn" href="#book">Book a visit</a>
          <div className="slots-wrap">
            <h2 className="slots-h">Next free times</h2>
            <ul className="slots" id="hero-slots">
              {nextFree.map((free) => (
                <li key={`${dayKey(free.entry)}-${free.slot.mins}`}>
                  <button type="button" onClick={() => pickFreeTime(free)}>
                    {dayName(free.entry)}{' '}
                    <small>{label(free.slot.mins)}</small>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <figure className="hero-pic">
          <img
            src={photo.src}
            srcSet={photo.srcSet}
            sizes="(max-width: 860px) 100vw, 49vw"
            width={photo.width}
            height={photo.height}
            alt="A German Shepherd puppy standing at the front of a small boat"
            fetchPriority="high"
          />
        </figure>
      </section>

      <section className="book" id="book" aria-labelledby="book-h" ref={bookRef}>
        <div className="section-head">
          <h2 id="book-h">Book a visit</h2>
          <p>Choose a time that suits you. We'll send a text the day before to remind you.</p>
        </div>

        {booked ? (
          <div className="book-done" id="book-done" tabIndex={-1} ref={doneRef}>
            <h3>You're booked in.</h3>
            <p id="done-summary">{booked}</p>
            <p className="note">This is a concept site, so nothing was booked. On the real site this goes to the clinic's calendar.</p>
            <button className="btn btn-ghost" type="button" id="book-again" onClick={bookAgain}>Book another visit</button>
          </div>
        ) : (
          <form className="book-form" id="book-form" noValidate onSubmit={confirm} ref={formRef}>
            <fieldset className="choice">
              <legend>Your pet</legend>
              <div className="choice-row">
                {['Dog', 'Cat'].map((pet) => (
                  <label className="choice-item" key={pet}>
                    <input type="radio" name="pet" value={pet} checked={form.pet === pet} onChange={update('pet')} />
                    <span>{pet}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="field">
              <span>Pet's name</span>
              <input name="petName" required autoComplete="off" ref={petNameRef} value={form.petName} onChange={update('petName')} {...errorProps('petName')} />
            </label>
            <label className="field field-wide">
              <span>What do they need?</span>
              <select name="service" id="service" required value={form.service} onChange={update('service')}>
                {SERVICES.map((s) => (
                  <option key={s.id} value={s.id}>{`${s.name} (from ${peso(s.price)})`}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Day</span>
              <select
                name="day"
                id="day"
                required
                value={day ? dayKey(day) : ''}
                onChange={(e) => {
                  clearError()
                  setForm((f) => ({ ...f, day: e.target.value, time: '' }))
                }}
              >
                {(days ?? []).map((entry) => (
                  <option key={dayKey(entry)} value={dayKey(entry)}>{dayName(entry)}</option>
                ))}
              </select>
            </label>
            <fieldset className="choice field-wide" aria-describedby={badField === 'time' ? 'book-error' : undefined}>
              <legend>Time</legend>
              <div className="times" id="times">
                {days && !day && <p className="empty">No free times this week. Please call the clinic.</p>}
                {day?.slots.map((s) => (
                  <label className="choice-item" key={s.mins}>
                    <input
                      type="radio"
                      name="time"
                      value={s.mins}
                      disabled={!s.free}
                      checked={form.time === String(s.mins)}
                      onChange={(e) => {
                        clearError()
                        // Pin the day with the time, so a refresh of the free times can't move the booking to another day.
                        setForm((f) => ({ ...f, day: dayKey(day), time: e.target.value }))
                      }}
                    />
                    <span>
                      {label(s.mins)}
                      {!s.free && <span className="sr-only"> (taken)</span>}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="field">
              <span>Your name</span>
              <input name="owner" required autoComplete="name" value={form.owner} onChange={update('owner')} {...errorProps('owner')} />
            </label>
            <label className="field">
              <span>Mobile number</span>
              <input name="phone" type="tel" required autoComplete="tel" inputMode="tel" value={form.phone} onChange={update('phone')} {...errorProps('phone')} />
            </label>
            <div className="book-foot field-wide">
              <p className="form-error" id="book-error" role="alert">{error && <span key={tries}>{error}</span>}</p>
              <button className="btn" type="submit" disabled={days === null}>Confirm booking</button>
            </div>
            <noscript className="field-wide"><p className="note">Booking online needs JavaScript turned on.</p></noscript>
          </form>
        )}
      </section>
    </>
  )
}
