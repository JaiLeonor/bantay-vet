import { HOURS } from '../data/hours.js'

// Some slots show as taken so the calendar looks like a real clinic's week.
// The pattern comes from the date, so it stays the same on every visit that day.
function taken(dayIndex, mins, dateNum) {
  return (dateNum * 7 + mins / 30 + dayIndex * 3) % 5 < 2
}

// Half-hour slots for one day. Today's slots start at least an hour from now.
function slotsFor(date, isToday, nowMins) {
  const dow = date.getUTCDay()
  const hours = HOURS[dow].hours
  if (!hours) return []
  const out = []
  for (let m = hours[0] * 60; m < hours[1] * 60; m += 30) {
    if (isToday && m < nowMins + 60) continue
    out.push({ mins: m, free: !taken(dow, m, date.getUTCDate()) })
  }
  return out
}

// Up to seven of the next ten days that still have a free slot.
// Each entry: { d: the date, i: days from today, slots }.
export function upcomingDays(today) {
  const days = []
  for (let i = 0; i < 10 && days.length < 7; i++) {
    const d = new Date(today.date.getTime() + i * 86400000)
    const slots = slotsFor(d, i === 0, today.minutes)
    if (slots.some((s) => s.free)) days.push({ d, i, slots })
  }
  return days
}

export function dayName(entry) {
  if (entry.i === 0) return 'Today'
  if (entry.i === 1) return 'Tomorrow'
  return entry.d.toLocaleDateString('en-PH', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' })
}
