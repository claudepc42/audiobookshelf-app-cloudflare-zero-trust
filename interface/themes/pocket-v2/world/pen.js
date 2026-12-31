/* Drawing with dots. A drawing is a list of rows: # dark, x a little lighter, o lighter still, : light, everything else is
   see-through. What comes out are dots, [x, y, tone], with y counted downwards like on the screen. */
const TONES = { '#': 1, x: 2, o: 3, ':': 4 }
export const GROUND = 8

export const grid = (wide, high) => ({ wide, high, dots: new Uint8Array(wide * high) })
export const set = (to, x, y, tone) => {
  if (x >= 0 && y >= 0 && x < to.wide && y < to.high) to.dots[y * to.wide + x] = tone
}

// A drawing with its lower left corner at x, y. side -1 looks the other way
export function dotsOf(rows, x, y, side = 1) {
  const wide = Math.max(...rows.map((row) => row.length))
  const out = []
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) if (TONES[row[c]]) out.push([x + (side > 0 ? c : wide - 1 - c), y - (rows.length - 1 - r), TONES[row[c]]])
  })
  return out
}

// With a light line around it, so that it can be told from the picture behind. line: another tone, or 0 for none.
// faint: only every other dot, for what you can see through
export function stamp(to, dots, line = 4, faint = false) {
  if (line) for (const [x, y] of dots) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (!faint || (x + a + y + b) % 2) set(to, x + a, y + b, line)
  for (const [x, y, tone] of dots) if (!faint || (x + y) % 2) set(to, x, y, tone)
}

// Turned by any angle around a point of the drawing, counted from its upper left corner. Quarter turns keep every dot
export function turned(rows, angle, [cx, cy], x, y, side = 1) {
  const wide = Math.max(...rows.map((row) => row.length))
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)]
  const far = Math.ceil(Math.hypot(wide, rows.length))
  const out = []
  for (let b = -far; b <= far; b++) {
    for (let a = -far; a <= far; a++) {
      const u = Math.round(a * cos + b * sin + cx)
      const v = Math.round(-a * sin + b * cos + cy)
      const tone = TONES[rows[v]?.[u]]
      if (tone) out.push([Math.round(x) + side * a, Math.round(y) + b, tone])
    }
  }
  return out
}

// Hangs from a point above: every row is pushed aside a little more than the one before
export const hung = (dots, top, swing) => dots.map(([x, y, tone]) => [x + Math.round(Math.sin(swing) * (y - top)), top + Math.round((y - top) * Math.cos(swing)), tone])
export const moved = (dots, x, y) => dots.map(([a, b, tone]) => [a + x, b + y, tone])
export const pick = (list, n) => list[((Math.floor(n) % list.length) + list.length) % list.length]
export const between = (low, value, high) => Math.min(high, Math.max(low, value))

// A band along these points, with a dark edge. wide: (how far along, 0 to 1) => how wide it is there
export function band(points, wide, inside = 3) {
  const all = new Set()
  const at = (x, y) => (Math.round(x) + 500) * 1000 + Math.round(y) + 500
  points.slice(1).forEach(([c, d], n) => {
    const [a, b] = points[n]
    const far = Math.hypot(c - a, d - b) || 1
    for (let t = 0; t < 1; t += 0.5 / far) {
      const half = wide((n + t) / (points.length - 1)) / 2
      for (let k = -half; k <= half; k += 0.4) all.add(at(a + (c - a) * t - ((d - b) / far) * k, b + (d - b) * t + ((c - a) / far) * k))
    }
  })
  return [...all].map((one) => {
    const edge = !(all.has(one - 1) && all.has(one + 1) && all.has(one - 1000) && all.has(one + 1000))
    return [Math.floor(one / 1000) - 500, (one % 1000) - 500, edge ? 1 : inside]
  })
}

// A round thing that rolls: what(across, along) says what is where, seen from its middle
export function round(radius, turn, what) {
  const size = Math.round(radius * 2)
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  return Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (__, x) => {
      const [a, b] = [x - (size - 1) / 2, y - (size - 1) / 2]
      return what(a * c + b * s, -a * s + b * c, Math.hypot(a, b)) || '.'
    }).join('')
  )
}
