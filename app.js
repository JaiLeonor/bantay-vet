// Bantay Vet: next free times, booking, prices and hours. No libraries.

const SERVICES = [
  ['checkup', 'Check-up', 500, 'A full nose-to-tail exam and a weight check.'],
  ['vaccine', 'Vaccination', 650, 'Puppy and kitten series, boosters and anti-rabies.'],
  ['deworm', 'Deworming', 300, 'Tablets or a spot-on, with a reminder for the next dose.'],
  ['lab', 'Blood test', 900, 'Results the same day for most tests.'],
  ['dental', 'Dental cleaning', 3000, 'Scaling and polishing under light anaesthesia.'],
  ['spay', 'Spay or neuter', 4500, 'Day surgery; your pet goes home the same evening.'],
]

// Clinic hours, Sunday first like Date#getDay. null = closed.
const HOURS = [
  ['Sunday', null],
  ['Monday', [9, 18]],
  ['Tuesday', [9, 18]],
  ['Wednesday', [9, 18]],
  ['Thursday', [9, 18]],
  ['Friday', [9, 18]],
  ['Saturday', [9, 14]],
]

const peso = (n) => '₱' + n.toLocaleString('en-PH')

// The clinic is in Quezon City, so times follow Philippine time wherever the visitor is.
function manilaToday() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  )
  const date = new Date(Date.UTC(+parts.year, +parts.month - 1, +parts.day))
  return { date, minutes: +parts.hour * 60 + +parts.minute }
}

function label(mins) {
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
}

// Some slots show as taken so the calendar looks like a real clinic's week.
// The pattern comes from the date, so it stays the same on every visit that day.
function taken(dayIndex, mins, dateNum) {
  return ((dateNum * 7 + mins / 30 + dayIndex * 3) % 5) < 2
}

function slotsFor(date, isToday, nowMins) {
  const dow = date.getUTCDay()
  const h = HOURS[dow][1]
  if (!h) return []
  const out = []
  for (let m = h[0] * 60; m < h[1] * 60; m += 30) {
    if (isToday && m < nowMins + 60) continue
    out.push({ mins: m, free: !taken(dow, m, date.getUTCDate()) })
  }
  return out
}

const today = manilaToday()
const days = []
for (let i = 0; i < 10 && days.length < 7; i++) {
  const d = new Date(today.date.getTime() + i * 86400000)
  const slots = slotsFor(d, i === 0, today.minutes)
  if (slots.some((s) => s.free)) days.push({ d, i, slots })
}

function dayName(entry) {
  if (entry.i === 0) return 'Today'
  if (entry.i === 1) return 'Tomorrow'
  return entry.d.toLocaleDateString('en-PH', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' })
}

// Booking form
const service = document.getElementById('service')
SERVICES.forEach(([id, name, price]) => service.add(new Option(`${name} (from ${peso(price)})`, id)))

const daySelect = document.getElementById('day')
days.forEach((entry, idx) => daySelect.add(new Option(dayName(entry), String(idx))))

const times = document.getElementById('times')
function renderTimes(selectedMins) {
  const entry = days[Number(daySelect.value)]
  times.innerHTML = ''
  if (!entry) {
    times.innerHTML = '<p class="empty">No free times this week. Please call the clinic.</p>'
    return
  }
  entry.slots.forEach((s) => {
    const l = document.createElement('label')
    l.className = 'choice-item'
    l.innerHTML = `<input type="radio" name="time" value="${s.mins}" ${s.free ? '' : 'disabled'} ${s.mins === selectedMins ? 'checked' : ''}><span>${label(s.mins)}${s.free ? '' : '<span class="sr-only"> (taken)</span>'}</span>`
    times.append(l)
  })
}
daySelect.addEventListener('change', () => renderTimes())
renderTimes()

// Next free times in the hero: the first three free slots across the coming days.
const heroSlots = document.getElementById('hero-slots')
const next = []
days.forEach((entry, idx) => entry.slots.forEach((s) => s.free && next.length < 3 && next.push({ idx, entry, s })))
next.forEach(({ idx, entry, s }) => {
  const li = document.createElement('li')
  const b = document.createElement('button')
  b.type = 'button'
  b.innerHTML = `${dayName(entry)}<small>${label(s.mins)}</small>`
  b.setAttribute('aria-label', `Book ${dayName(entry)} at ${label(s.mins)}`)
  b.addEventListener('click', () => {
    daySelect.value = String(idx)
    renderTimes(s.mins)
    document.getElementById('book').scrollIntoView()
    document.querySelector('input[name="petName"]').focus({ preventScroll: true })
  })
  li.append(b)
  heroSlots.append(li)
})

const form = document.getElementById('book-form')
const error = document.getElementById('book-error')
const done = document.getElementById('book-done')

form.addEventListener('submit', (e) => {
  e.preventDefault()
  const data = new FormData(form)
  const missing = [
    ['petName', "your pet's name"],
    ['time', 'a time'],
    ['owner', 'your name'],
    ['phone', 'your mobile number'],
  ].find(([k]) => !String(data.get(k) || '').trim())
  if (missing) {
    error.textContent = `Please add ${missing[1]}.`
    const el = form.querySelector(`[name="${missing[0]}"]:not(:disabled)`)
    el?.focus()
    return
  }
  error.textContent = ''
  const entry = days[Number(data.get('day'))]
  const svc = SERVICES.find((s) => s[0] === data.get('service'))
  const when = entry.i < 2 ? dayName(entry).toLowerCase() : `on ${dayName(entry)}`
  document.getElementById('done-summary').textContent =
    `${data.get('petName').trim()} (${data.get('pet').toLowerCase()}) for ${svc[1].toLowerCase()}, ${when} at ${label(Number(data.get('time')))}. We'll text ${data.get('phone').trim()} the day before.`
  form.hidden = true
  done.hidden = false
  done.focus()
})

document.getElementById('book-again').addEventListener('click', () => {
  form.reset()
  renderTimes()
  done.hidden = true
  form.hidden = false
  form.querySelector('input[name="petName"]').focus()
})

// Prices
const list = document.getElementById('price-list')
SERVICES.forEach(([, name, price, desc]) => {
  const li = document.createElement('li')
  li.innerHTML = `<span class="p-name">${name}</span><span class="p-price">from ${peso(price)}</span><span class="p-desc">${desc}</span>`
  list.append(li)
})

// Hours, Monday first, today marked
const hoursBody = document.getElementById('hours')
const dow = today.date.getUTCDay()
;[1, 2, 3, 4, 5, 6, 0].forEach((i) => {
  const [name, h] = HOURS[i]
  const tr = document.createElement('tr')
  if (i === dow) tr.className = 'today'
  tr.innerHTML = `<th scope="row">${name}${i === dow ? ' (today)' : ''}</th><td>${h ? `${label(h[0] * 60)} – ${label(h[1] * 60)}` : 'Closed'}</td>`
  hoursBody.append(tr)
})
