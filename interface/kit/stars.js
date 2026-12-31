// Stars, for ratings. `step` is how fine they are: whole ones (1), halves (0.5) or quarters (0.25)

const known = (step) => ([1, 0.5, 0.25].includes(parseFloat(step)) ? parseFloat(step) : 0.5)

// How much of a row of five stars is filled, in percent
export const fillOf = (stars) => (Math.max(0, Math.min(5, stars || 0)) / 5) * 100

// 4.333 -> "4.5", or "4.25" with quarters
export function starText(stars, step) {
  const fine = known(step)
  const snapped = Math.round(Math.max(0, Math.min(5, +stars || 0)) / fine) * fine
  return String(Number(snapped.toFixed(fine === 0.25 ? 2 : 1)))
}

// Which rating a finger or the mouse points at on a row of stars, or null when there is no way to tell
export function starsAt(event, row, step) {
  const fine = known(step)
  const place = row.getBoundingClientRect()
  const point = event.touches?.[0] || event.changedTouches?.[0] || event
  const stars = Math.ceil(((point.clientX - place.left) / place.width) * (5 / fine)) * fine
  return Number.isFinite(stars) ? Math.max(fine, Math.min(5, stars)) : null
}
