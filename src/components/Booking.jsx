import { useEffect, useRef, useState } from 'react'
import { SERVICES } from '../data/services.js'
import { label, peso } from '../lib/format.js'
import { manilaToday } from '../lib/manila.js'
import { dayName, upcomingDays } from '../lib/slots.js'

const EMPTY_FORM = { pet: 'Dog', petName: '', service: SERVICES[0].id, day: '0', time: '', owner: '', phone: '' }

// The first screen and the booking form. They live in one component because tapping one of the
// "next free times" on the first screen fills in the form.
export default function Booking() {
  // Upcoming days with a free time. null until worked out in the browser: free times depend on
  // today's date, so they must never be baked in at build time.
  const [days, setDays] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [booked, setBooked] = useState(null)

  const bookRef = useRef(null)
  const formRef = useRef(null)
  const petNameRef = useRef(null)
  const doneRef = useRef(null)
  const bookingAgain = useRef(false)

  useEffect(() => setDays(upcomingDays(manilaToday())), [])

  // Move focus to the confirmation once it shows, and back to the form after "book another visit".
  useEffect(() => {
    if (booked) {
      doneRef.current.focus()
    } else if (bookingAgain.current) {
      bookingAgain.current = false
      petNameRef.current.focus()
    }
  }, [booked])

  const day = days?.[Number(form.day)]
  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  // The first three free times across the coming days.
  const nextFree = (days ?? [])
    .flatMap((entry, idx) => entry.slots.filter((s) => s.free).map((slot) => ({ idx, entry, slot })))
    .slice(0, 3)

  function pickFreeTime({ idx, slot }) {
    setForm((f) => ({ ...f, day: String(idx), time: String(slot.mins) }))
    bookRef.current.scrollIntoView()
    petNameRef.current?.focus({ preventScroll: true })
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
      setError(`Please add ${missing[1]}.`)
      formRef.current.querySelector(`[name="${missing[0]}"]:not(:disabled)`)?.focus()
      return
    }
    setError('')
    const service = SERVICES.find((s) => s.id === form.service)
    const when = day.i < 2 ? dayName(day).toLowerCase() : `on ${dayName(day)}`
    setBooked(
      `${form.petName.trim()} (${form.pet.toLowerCase()}) for ${service.name.toLowerCase()}, ${when} at ${label(Number(form.time))}. ` +
        `We'll text ${form.phone.trim()} the day before.`,
    )
  }

  function bookAgain() {
    setForm(EMPTY_FORM)
    bookingAgain.current = true
    setBooked(null)
  }

  return (
    <>
      <section className="hero" id="top">
        <div className="hero-copy">
          <h1>Gentle care for dogs and cats.</h1>
          <p className="lead">Check-ups, vaccines and surgery in Quezon City. Book online in under a minute.</p>
          <a className="btn" href="#book">Book a visit</a>
          <div className="slots-wrap">
            <h2 className="slots-h">Next free times</h2>
            <ul className="slots" id="hero-slots">
              {nextFree.map((free) => (
                <li key={`${free.idx}-${free.slot.mins}`}>
                  <button
                    type="button"
                    aria-label={`Book ${dayName(free.entry)} at ${label(free.slot.mins)}`}
                    onClick={() => pickFreeTime(free)}
                  >
                    {dayName(free.entry)}
                    <small>{label(free.slot.mins)}</small>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <figure className="hero-pic">
          <img
            src="/img/german-shepherd-puppy-31894384388.jpg"
            width="1920"
            height="1280"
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
              <input name="petName" required autoComplete="off" ref={petNameRef} value={form.petName} onChange={update('petName')} />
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
                value={form.day}
                onChange={(e) => setForm((f) => ({ ...f, day: e.target.value, time: '' }))}
              >
                {(days ?? []).map((entry, idx) => (
                  <option key={entry.i} value={String(idx)}>{dayName(entry)}</option>
                ))}
              </select>
            </label>
            <fieldset className="choice field-wide">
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
                      onChange={update('time')}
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
              <input name="owner" required autoComplete="name" value={form.owner} onChange={update('owner')} />
            </label>
            <label className="field">
              <span>Mobile number</span>
              <input name="phone" type="tel" required autoComplete="tel" inputMode="tel" value={form.phone} onChange={update('phone')} />
            </label>
            <div className="book-foot field-wide">
              <p className="form-error" id="book-error" role="alert">{error}</p>
              <button className="btn" type="submit">Confirm booking</button>
            </div>
          </form>
        )}
      </section>
    </>
  )
}
