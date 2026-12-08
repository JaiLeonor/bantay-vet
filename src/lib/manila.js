import { useEffect, useState } from 'react'

// The clinic is in Quezon City, so times follow Philippine time wherever the visitor is.
// Returns today's Manila date (as a UTC midnight) and the minutes since midnight.
export function manilaToday() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  )
  const date = new Date(Date.UTC(+parts.year, +parts.month - 1, +parts.day))
  return { date, minutes: +parts.hour * 60 + +parts.minute }
}

// Today in Manila, or null until the page is running in the browser.
// The built HTML must not depend on the day it was built, so the clock is read only after load.
export function useManilaToday() {
  const [today, setToday] = useState(null)
  useEffect(() => setToday(manilaToday()), [])
  return today
}
