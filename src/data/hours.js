// Clinic hours as [opens, closes] in whole hours; null means closed.
// Sunday comes first to match Date#getDay.
export const HOURS = [
  { day: 'Sunday', hours: null },
  { day: 'Monday', hours: [9, 18] },
  { day: 'Tuesday', hours: [9, 18] },
  { day: 'Wednesday', hours: [9, 18] },
  { day: 'Thursday', hours: [9, 18] },
  { day: 'Friday', hours: [9, 18] },
  { day: 'Saturday', hours: [9, 14] },
]
