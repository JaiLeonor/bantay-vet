import { HOURS } from '../data/hours.js'
import { label } from '../lib/format.js'
import { useManilaToday } from '../lib/manila.js'

// Monday first reads more naturally than Date's Sunday-first order.
const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0]

// The weekly hours, with today marked once the page is running in the browser.
export default function HoursTable() {
  const today = useManilaToday()?.date.getUTCDay()

  return (
    <table className="hours">
      <caption>Clinic hours</caption>
      <tbody id="hours">
        {MONDAY_FIRST.map((i) => {
          const { day, hours } = HOURS[i]
          const isToday = i === today
          return (
            <tr key={day} className={isToday ? 'today' : undefined}>
              <th scope="row">{isToday ? `${day} (today)` : day}</th>
              <td>{hours ? `${label(hours[0] * 60)} – ${label(hours[1] * 60)}` : 'Closed'}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
