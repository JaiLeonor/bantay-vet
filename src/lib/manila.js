import { useEffect, useState } from 'react'

// The clinic is in Quezon City, so times follow Philippine time wherever the visitor is.
// Reads today's Manila date (as a UTC midnight) and the minutes since midnight.
function readManila() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  )
  const date = new Date(Date.UTC(+parts.year, +parts.month - 1, +parts.day))
  return { date, minutes: +parts.hour * 60 + +parts.minute }
}

// One reading shared by every island, so the booking form and the hours table always agree on "today",
// even when their scripts start on either side of midnight.
let current = null
const listeners = new Set()
let watching = false

function refresh() {
  current = readManila()
  listeners.forEach((setToday) => setToday(current))
  return current
}

// Keeps the reading fresh while the page stays open: once a minute, and when the visitor comes back to the tab.
function watchClock() {
  if (watching) return
  watching = true
  setInterval(refresh, 60 * 1000)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refresh()
  })
}

// The shared reading (taken now if nothing has read the clock yet).
export function manilaToday() {
  return current ?? refresh()
}

// A fresh reading, shared with every island. Used before a booking is accepted.
export const manilaNow = refresh

// Today in Manila, or null until the page is running in the browser.
// The built HTML must not depend on the day it was built, so the clock is read only after load.
export function useManilaToday() {
  const [today, setToday] = useState(null)
  useEffect(() => {
    watchClock()
    setToday(manilaToday())
    listeners.add(setToday)
    return () => listeners.delete(setToday)
  }, [])
  return today
}
