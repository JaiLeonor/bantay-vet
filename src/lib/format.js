export const peso = (n) => '₱' + n.toLocaleString('en-PH')

// 570 -> "9:30 am"
export function label(mins) {
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
}
