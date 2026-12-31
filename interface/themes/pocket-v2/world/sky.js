import { grid, set } from './pen'

/* The sky behind a landscape, when it is the picture on top of the big player: clouds, birds, a sun or a moon. In front of a cover
   there is none. It stands still, so it is drawn only once for every landscape and every size. */
const CLOUDS = [
  ['......####......', '...##########...', '..############..', '.##############.', '################'],
  ['....###....', '..#######..', '###########'],
  ['...####........', '.#########.....', '###############']
]
const BIRD = ['##...##', '..#.#..', '...#...']
const BAT = ['#...#...#', '##.###.##', '#########', '.#.###.#.', '...#.#...']
const WEAVE = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
const [DARK, AIR, LIGHT] = [1, 3, 4]

export function sky(land, wide, high) {
  const to = grid(wide, high)
  const put = (rows, x, y, tone) => rows.forEach((row, b) => [...row].forEach((dot, a) => dot === '#' && set(to, Math.round(x + a), Math.round(y + b), tone)))
  const disc = (x, y, r, tone) => {
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.hypot(a, b) <= r + 0.2) set(to, Math.round(x + a), Math.round(y + b), tone)
  }
  to.dots.fill(AIR)
  // Lighter towards the ground, woven like everything else
  for (let y = Math.round(high * 0.4); y < high; y++) for (let x = 0; x < wide; x++) if (WEAVE[y & 3][x & 3] < Math.min(8, ((y / high - 0.4) / 0.32) * 8)) set(to, x, y, LIGHT)
  const up = high * 0.24
  if (land === 'desert') disc(wide * 0.68, high * 0.36, 11, LIGHT)
  else if (land === 'coast') {
    disc(wide * 0.3, high * 0.33, 8, LIGHT)
    put(CLOUDS[2], wide * 0.52, up + 5, LIGHT)
    put(BIRD, wide * 0.47, high * 0.44, DARK)
    put(BIRD, wide * 0.57, high * 0.4, DARK)
  } else if (land === 'graveyard' || land === 'castle') {
    // The moon, as a sickle
    disc(wide * 0.72, high * 0.33, 9, LIGHT)
    disc(wide * 0.72 - 4, high * 0.33 - 2, 7, AIR)
    const flies = land === 'castle' ? BIRD : BAT
    put(flies, wide * 0.3, high * 0.34, DARK)
    put(flies, wide * 0.43, high * 0.27, DARK)
  } else {
    put(CLOUDS[0], wide * 0.12, up + 6, LIGHT)
    put(CLOUDS[1], wide * 0.47, up + 16, LIGHT)
    put(CLOUDS[2], wide * 0.68, up + 3, LIGHT)
  }
  return Object.assign(to, { land })
}
