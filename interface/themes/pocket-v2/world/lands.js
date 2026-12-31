import { between, dotsOf, round, set } from './pen'

/* The landscape they walk through. It rolls past while they walk: what grows at the wayside as fast as the ground, trees and
   houses further back at half that speed, and the hills behind hardly at all. Every chapter has one of its own, and it comes in
   from the side, so you walk from one into the next.

   It is only there to look at. Nothing in here is ever in anybody's way. In the drawings : is what shines or is white. */

// ---------- at the wayside
const GRASS = ['#...#.', '.#.#.#', '.#.#.#', '..###.']
const TUFT = ['.#.#', '#.#.', '.##.']
const FLOWER = ['.o.', 'o:o', '.o.', '.#.', '##.', '.#.']
const STONE = ['..###..', '.#oo##.', '#oooox#', '#######']
const FENCE = ['.#....#....#.', '#############', '.#....#....#.', '#############', '.#....#....#.', '.#....#....#.']
const MUSHROOM = ['.####.', '#:xx:#', '#xx:x#', '######', '..oo..', '..oo..']
const STUMP = ['.######.', '#oooooo#', '.######.', '.#xxxx#.', '#xxxxxx#']
const BONES = ['#.....#', '#######', '.#:#:#.', '.#:::#.', '..#:#..']
const PRICKLY = ['..#..', '#.#..', '#.#.#', '###.#', '..###', '..#..', '..#..']
const HYDRANT = ['..#..', '.###.', '#####', '.#o#.', '.#o#.', '#####']
const SNOW = ['...::...', '.::::::.', '::::::::']
const SHELL = ['..#..', '.#o#.', '#o#o#', '#####']
const GRAVE = ['..###..', '.#ooo#.', '#oo#oo#', '#o###o#', '#oo#oo#', '#oo#oo#', '#ooooo#', '#ooooo#']
const CROSS = ['..#..', '..#..', '#####', '..#..', '..#..', '..#..', '..#..']

// ---------- further back
const crown = (r, seed) => round(r, 0, (a, b, far) => {
  const edge = r + Math.sin(Math.atan2(b, a) * 7 + seed) * 0.5
  return far > edge ? '' : far > edge - 1.2 ? '#' : a + b > r * 0.35 ? 'x' : 'o'
})
const centered = (rows, wide) => rows.map((row) => '.'.repeat(Math.floor((wide - row.length) / 2)) + row)
const tree = (r, seed, trunk) => [...crown(r, seed), ...centered([...Array(trunk).fill('#x#'), '#xxx#'], r * 2)]
function fir(tiers, white) {
  const rows = []
  for (let k = 0; k < tiers; k++) {
    for (let y = 0; y < 5; y++) {
      const half = Math.round(k * 0.9 + y * 0.9)
      const middle = (white && y < 2 ? ':' : 'o').repeat(half) + 'x'.repeat(half)
      rows.push(half ? `#${middle}#` : '##')
    }
    rows.push('#'.repeat(rows[rows.length - 1].length))
  }
  return centered([...rows, '##', '##'], tiers * 2 + 10)
}
const HOUSE = ['........#........', '.......#x#..###..', '......#xxx#.#x#..', '.....#xxxxx##x#..', '....#xxxxxxx#x#..', '...#xxxxxxxxx##..', '..#xxxxxxxxxxx#..', '.#xxxxxxxxxxxxx#.', '#################', '..#ooooooooooo#..', '..#o###ooo###o#..', '..#o#:#ooo#:#o#..', '..#o###ooo###o#..', '..#ooo####oooo#..', '..#ooo#xx#oooo#..', '..#ooo#xx#oooo#..', '..#############..']
const LAMP = ['.#####.', '.#:::#.', '#:::::#', '#:::::#', '#######', '..###..', ...Array(13).fill('...#...'), '..###..']
const HUT = ['......:::......', '.....:###:.....', '....:#xxx#:....', '...:#xxxxx#:...', '..:#xxxxxxx#:..', '.:#xxxxxxxxx#:.', '.#############.', '..#ooooooooo#..', '..#o###ooooo#..', '..#o#:#o###o#..', '..#o###o#x#o#..', '..#ooooo#x#o#..', '..###########..']
const SNOWMAN = ['...#####...', '...#####...', '.#########.', '...#:::#...', '..#:#:#:#..', '..#::x::#..', '...#:::#...', '..#:::::#..', '.#:::#:::#.', '.#:::::::#.', '.#:::#:::#.', '..#:::::#..', '...#####...']
const PALM = ['....###...###....', '..##oo##.#oo##...', '.#oo##oo#oo##o#..', '#o##..#oo#oo#.#..', '##..##oo#oo#oo#..', '#..#oo###o##.#oo#', '..#o##.#xx#...#o#', '..##...#xx#....##', '..#....#xx#......', '.......#xx#......', '........#xx#.....', '........#xx#.....', '........#xx#.....', '.........#xx#....', '.........#xx#....', '.........#xx#....', '........##xx##...']
const LIGHTHOUSE = ['....###....', '...#####...', '...#:::#...', '...#:::#...', '..#######..', '...#ooo#...', '...#ooo#...', '...#xxx#...', '...#xxx#...', '...#ooo#...', '...#ooo#...', '..#xxxxx#..', '..#xxxxx#..', '..#ooooo#..', '..#ooooo#..', '..#xxxxx#..', '..#xxxxx#..', '.#ooooooo#.', '.#ooo#ooo#.', '.#oo###oo#.', '###########']
const CACTUS = ['....###....', '...#oxo#...', '...#oxo#...', '.#.#oxo#...', '#o##oxo#.#.', '#o##oxo##o#', '#oooxxo##o#', '.###oxoooo#', '...#oxo###.', '...#oxo#...', '...#oxo#...', '...#oxo#...', '...#oxo#...', '...#oxo#...']
const ROCK = ['...#########...', '..#ooooooooo#..', '..#oxoooxooo#..', '.#oooooooooox#.', '.#xooxoooooxx#.', '.#ooo####oooo#.', '#oox#....#ooxx#', '#ooo#....#oooo#', '#xoo#....#ooox#', '#####....######']
const DEAD = ['#.....#...#..', '.#.#..#..#..#', '.##...##.#.#.', '..##..#.##...', '...##.#.#....', '....####.....', '.....##..##..', '.....##.##...', '.....####....', '.....##......', '.....##......', '.....##......', '.....##......', '....####.....', '...######....']
const TOWER = ['......##.....', '......#oo#...', '......#ooo#..', '......#oo#...', '......##.....', '......#......', '.....###.....', '....#xxx#....', '...#xxxxx#...', '..#xxxxxxx#..', '.###########.', '..#ooooooo#..', '..#oo###oo#..', '..#oo#:#oo#..', '..#oo#:#oo#..', '..#oo###oo#..', '..#ooooooo#..', '..#oxxoooo#..', '..#ooooxxo#..', '..#ooooooo#..', '..#oo###oo#..', '..#o#xxx#o#..', '..#o#xxx#o#..', '..#########..']
const WALL = ['###..###..###..###', '#o####o####o####o#', '#oooooooooooooooo#', '#oxxooooooxxoooooo#'.slice(0, 18), '#oooooxxooooooxxo#', '#oooooooooooooooo#', '#ooxxooooxxooooxo#', '#oooooooooooooooo#']
// Its sails turn
const MILL = { rows: ['....###....', '...#xxx#...', '..#xxxxx#..', '..#######..', '...#ooo#...', '...#ooo#...', '..#ooooo#..', '..#oo#oo#..', '..#oo#oo#..', '..#ooooo#..', '.#ooooooo#.', '.#oo###oo#.', '.#oo#x#oo#.', '.#oo#x#oo#.', '.#########.'], turns: [5, 12] }

const TREE = tree(7, 1, 5)
const ROUND = tree(5, 3, 6)
const BUSH = crown(5, 2).slice(0, 7)
const [FIR, SMALL_FIR, WHITE_FIR] = [fir(3), fir(2), fir(3, true)]

// ---------- the hills: how high they are, from left to right for ever
const waves = (base, ...all) => (n) => all.reduce((high, [much, long, shift = 0]) => high + much * Math.sin(n / long + shift), base)
const chance = (n) => Math.abs(Math.sin(n * 127.1) * 43758.5453) % 1
const peaks = (n) => {
  let high = 5
  for (let k = Math.floor(n / 26) - 1; k < n / 26 + 2; k++) high = Math.max(high, 17 + chance(k) * 11 - Math.abs(n - (k + chance(k + 0.5) * 0.7) * 26) * 1.05)
  return high
}
// House after house. Some have a light on
const skyline = (n) => 9 + Math.floor(chance(Math.floor(n / 9)) * 15) - (Math.floor(n / 9) % 3 === 0 && n % 9 > 5 ? 4 : 0)
const windows = (n, y, high) => y < high - 1 && n % 3 === 1 && y % 4 === 2 && chance(n * 3.7 + y) > 0.45

export const LANDS = [
  { id: 'meadow', hill: waves(8, [3, 19], [1.6, 7.7, 2]), far: [TREE, BUSH, TREE, ROUND, MILL], near: [GRASS, FLOWER, TUFT, FLOWER, STONE, FENCE] },
  { id: 'town', hill: skyline, lit: windows, steep: true, far: [LAMP, HOUSE, LAMP, ROUND], near: [HYDRANT, TUFT, FENCE] },
  { id: 'forest', hill: waves(11, [2.5, 13], [1.6, 2.3], [1, 1.1]), far: [FIR, SMALL_FIR, FIR, TREE], near: [MUSHROOM, GRASS, STUMP, TUFT] },
  { id: 'coast', hill: () => 6, sea: true, far: [PALM, LIGHTHOUSE, PALM], near: [SHELL, GRASS, STONE] },
  { id: 'mountains', hill: peaks, lit: (n, y, high) => high > 15 && y > high - 5 + (n % 3), far: [WHITE_FIR, HUT, WHITE_FIR, SNOWMAN], near: [SNOW, STONE, SNOW] },
  { id: 'desert', hill: waves(6, [3.4, 23], [1.2, 9, 1]), far: [CACTUS, ROCK, CACTUS], near: [BONES, PRICKLY, STONE] },
  { id: 'castle', hill: waves(10, [4, 27], [1.5, 8, 4]), far: [TOWER, WALL, TREE], near: [GRASS, STONE, FLOWER] },
  { id: 'graveyard', hill: waves(7, [3, 15], [1, 4.4, 1]), far: [DEAD, FENCE, DEAD], near: [GRAVE, TUFT, CROSS, GRAVE] }
]

export const landOf = (which) => LANDS[((which % LANDS.length) + LANDS.length) % LANDS.length]

const PLANES = { far: { speed: 0.45, gap: [14, 40] }, near: { speed: 1, gap: [12, 50] } }
const HILLS = 0.14

export class Scenery {
  constructor(random) {
    this.random = random
    this.clear()
  }
  clear() {
    this.far = []
    this.near = []
    this.hills = []
    this.drift = 0
  }
  // push: how far the ground has rolled. What is missing on either side is put there, in the landscape of now
  roll(push, wide, which) {
    const land = landOf(which)
    const { random } = this
    for (const [name, { speed, gap }] of Object.entries(PLANES)) {
      const list = this[name].filter((one) => one.x > -70 && one.x < wide + 90)
      list.forEach((one) => (one.x -= push * speed))
      const space = () => gap[0] + random() * (gap[1] - gap[0])
      const make = (beside) => {
        // Not the same twice in a row, where there is a choice
        const all = land[name].filter((art) => art !== beside?.art)
        const art = all[Math.floor(random() * all.length)] || land[name][0]
        return { art, wide: (art.rows || art)[0].length }
      }
      if (!list.length) list.push({ ...make(), x: random() * 24 - 12 })
      for (let last = list[list.length - 1]; last.x + last.wide < wide + 24; last = list[list.length - 1]) list.push({ ...make(last), x: last.x + last.wide + space() })
      for (let [first] = list; first.x > -10; [first] = list) {
        const one = make(first)
        list.unshift({ ...one, x: first.x - space() - one.wide })
      }
      this[name] = list
    }
    this.drift += push * HILLS
    const { hills } = this
    const column = (n, before) => ({ n, land, high: before === undefined || land.steep ? land.hill(n) : between(before - 1.2, land.hill(n), before + 1.2) })
    if (hills.length > wide * 2) hills.splice(0, hills.length)
    if (!hills.length) for (let n = Math.floor(this.drift); n < this.drift + wide + 2; n++) hills.push(column(n))
    while (hills[hills.length - 1].n < this.drift + wide + 1) hills.push(column(hills[hills.length - 1].n + 1, hills[hills.length - 1].high))
    while (hills[0].n > this.drift) hills.unshift(column(hills[0].n - 1, hills[0].high))
    while (hills[0].n < this.drift - 1) hills.shift()
  }
}

/* How it is drawn. The first four are the tones for # x o and :, then those the hills are woven from, and the tone of a light in
   them. 0 is see-through. */
export const LOOKS = {
  // In front of the cover: no hills, or it would be hidden. And never as dark as the figure, so that he stands out
  cover: { tones: [2, 2, 3, 4], hills: null },
  // Under a sky, or in a window of its own
  day: { tones: [2, 2, 3, 4], hills: [2, 3], light: 4 },
  // While a scene is played
  night: { tones: [1, 1, 1, 3], hills: [1, 2], light: 3 }
}

// The dots of a drawing. They are always the same, so they are worked out only once
const known = new Map()
function flat(rows) {
  if (!known.has(rows)) known.set(rows, dotsOf(rows, 0, 0))
  return known.get(rows)
}

export function landscape(to, { high, wide }, time, look, scenery) {
  const base = high - 1
  const { tones, hills, light } = look
  if (hills) {
    scenery.hills.forEach(({ n, land, high: top }) => {
      const x = n - Math.floor(scenery.drift)
      if (x < 0 || x >= wide) return
      for (let y = 0; y <= top; y++) {
        const edge = y > top - 1
        const shines = land.sea ? (n + y * 5 + Math.floor(time * 1.6)) % 13 < 4 && y % 3 === 1 : land.lit?.(n, y, top)
        set(to, x, base - y, shines ? light : edge || (x + y) % 2 ? hills[0] : hills[1])
      }
    })
  }
  const put = (dots, left = 0, down = 0) => {
    for (const [x, y, tone] of dots) set(to, left + x, down + y, tones[tone - 1])
  }
  for (const name of ['far', 'near']) {
    scenery[name].forEach(({ art, x }) => {
      if (x > wide || x < -30) return
      const left = Math.round(x)
      put(flat(art.rows || art), left, base)
      if (!art.turns) return
      const [cx, cy] = [left + art.turns[0], base - art.turns[1]]
      for (let k = 0; k < 4; k++) {
        const way = time * 0.7 + (k * Math.PI) / 2
        const [c, s] = [Math.cos(way), Math.sin(way)]
        for (let r = 1; r < 11; r++) put([[Math.round(cx + c * r), Math.round(cy + s * r), 1], ...(r > 3 ? [[Math.round(cx + c * r - s * 1.6), Math.round(cy + s * r + c * 1.6), 3]] : [])])
      }
    })
  }
}
