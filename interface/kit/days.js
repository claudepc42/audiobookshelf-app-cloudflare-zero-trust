// For <input type="date">, which speaks in days such as 2026-12-25

export function toDay(time) {
  if (!time) return ''
  const date = new Date(time)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

// Noon of that day, or null without one
export function fromDay(day) {
  if (!day) return null
  const [year, month, date] = day.split('-')
  return new Date(+year, +month - 1, +date, 12).getTime()
}
