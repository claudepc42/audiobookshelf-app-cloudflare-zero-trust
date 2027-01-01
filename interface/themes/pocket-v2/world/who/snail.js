import { dotsOf, moved, pick, round, stamp, turned } from '../pen'
import { crawl, crushes, follows, onto, onWheels } from './shared'

/* The snail. The slowest of all, so it gets the fastest vehicles: a bicycle, a race car, a monster truck, a train. Without one
   it sticks to everything, up the wall and down the other side. When you pick it up it hides in its shell, and the shell
   bounces. */
const SNAIL = [
  [
    '.............###.###.',
    '............#::##::##',
    '.....####...#:###:###',
    '...##::::##..###.###.',
    '..#::####::#..#...#..',
    '.#::#::::#::#.#..#...',
    '.#:#::##::#:##oo#o#..',
    '.#:#:#::#:#:#oooooo#.',
    '.#:#::#:#:#:#oooooo#.',
    '.#::#:::#::#oooo#oo#.',
    '..#::###::#oooooo##..',
    '.##::::::##ooooooo#..',
    '#oo######ooooooooo#..',
    '#oooooooooooooooo#...',
    '.################....'
  ],
  [
    '..............###.###',
    '.............#::##::#',
    '.....####....#:###:##',
    '...##::::##...###.###',
    '..#::####::#..#..#...',
    '.#::#::::#::#..##....',
    '.#:#::##::#:##oo#o#..',
    '.#:#:#::#:#:#oooooo#.',
    '.#:#::#:#:#:#oooooo#.',
    '.#::#:::#::#oooo#oo#.',
    '..#::###::#oooooo##..',
    '..##::::::#ooooooo#..',
    '.#oo#####ooooooooo#..',
    '.#ooooooooooooooo#...',
    '..###############....'
  ]
]
// Asleep the eyes are down
const SLEEPS = [...SNAIL[0].slice(2, 5).map((row) => row.slice(0, 12) + '.'.repeat(9)), ...SNAIL[0].slice(5, 7).map((row) => row.slice(0, 13) + '........'), '.#:#:#::#:#:#oooo#...', '.#:#::#:#:#:#ooooo#..', '.#::#:::#::#oo###o#..', ...SNAIL[0].slice(10)]
const SHELL = ['....####....', '..##::::##..', '.#::####::#.', '#::#::::#::#', '#:#::##::#:#', '#:#:#::#:#:#', '#:#::#:#:#:#', '#::#:::#::#.', '.#::###::##.', '.##::::::##.', '...######...']
const PEEK = ['###.###', '#::#::#', '###.###', '.#...#.']
// The head alone, for behind a window
const DRIVER = ['.###.###.', '#::##::##', '#:###:###', '.###.###.', '..#..#...', '.#ooo##..', '#oooooo#.', '#ooo#oo#.', '#oooooo#.']
const LITTLE = ['.##.##.', '#:##:#.', '.##.##.', '.#..#..', '#oooo#.', '#oooo#.']

const spokes = (r, turn) => round(r, turn, (a, b, far) => (far > r + 0.1 ? '' : far > r - 1.2 ? '#' : far < 0.8 || Math.abs(a) < 0.5 || Math.abs(b) < 0.5 ? '#' : ':'))
const tire = (r, turn) => round(r, turn, (a, b, far) => (far > r + 0.1 ? '' : far > r * 0.52 ? '#' : far < r * 0.2 ? '#' : Math.abs(a) < 0.7 ? 'o' : ':'))
// With thick lugs
const lugs = (r, turn) => round(r, turn, (a, b, far) => {
  if (far > r + 0.1) return ''
  if (far > r - 1.3) return Math.sin(Math.atan2(b, a) * 9) > -0.1 ? '#' : ''
  return far > r * 0.5 ? '#' : far < r * 0.18 ? '#' : Math.abs(a) < 0.9 || Math.abs(b) < 0.9 ? 'o' : ':'
})

const CAR = [
  '###.............................',
  '###..................###........',
  '.#................###:::##......',
  '.#....###########::::::::##.....',
  '.#########################oo###.',
  '#ooooooooooo::::ooooooooooooooo#',
  '#oo#####oooo:##:oooooo#####oooo#',
  '.##.....##oo::::oooo##.....#####',
  '..........##############........'
]
const TRUCK = [
  '..............##########........',
  '.............#:::#:::::##.......',
  '............#::::#::::::##......',
  '#####......#:::::#:::::::#......',
  '#ooo##################...###....',
  '#ooooooooooooooooooooooooooo###.',
  '#o::oooo:::oooooooooooooooooo::#',
  '#oo:::::::ooo::ooooo#oooooooo::#',
  '#ooo:::oooooooo:::oo#ooooooooo##',
  '################################',
  '..##......................##....',
  '...##....................##.....'
]
const ENGINE = [
  '....................####....',
  '############........####....',
  '#oooooooooo#.........##.....',
  '#o########o#...##....##.....',
  '#o#......#o#..####...##.....',
  '#o#......#o###############..',
  '#o#......#o#xxxxxxxxxxxxxx#.',
  '#o#......#o#x:x:x:x:x:x:xx##',
  '#o########o#xxxxxxxxxxxxxx##',
  '#oooooooooo#xxxxxxxxxxxxxx#.',
  '#oooooooooo###############..',
  '#oooooooooo#ooooooooooooo##.',
  '###########################.',
  '.........................###',
  '........................####'
]
const WAGON = ['..................', '..................', '..................', '##..............##', '#################.', '#oo#ooo#ooo#ooo#o#', '#oo#ooo#ooo#ooo#o#', '#oo#ooo#ooo#ooo#o#', '##################', '.################.']

// From the middle to each wheel
const HALF = [0, 0, 9.5, 9.5, 10.5]
// Only at its place in the vehicle, or on its way there
const rides = (world) => world.level > 1 && !['held', 'fly', 'sit', 'rise'].includes(world.him.does)

// The outline of a thing: corners, counted from its left edge
const WAYS = {
  crate: [[0, 0], [0, 13], [13, 13], [13, 0]],
  crates: [[0, 0], [0, 13], [13, 13], [13, 26], [26, 26], [26, 0]],
  books: [[-1, 0], [7, 12], [19, 12], [27, 0]]
}
const lengthOf = ([a, b], [c, d]) => Math.hypot(c - a, d - b)

const climbs = (world) => {
  onWheels(world, { front: 0, back: 0 })
  world.do('climb')
}
const STATES = {
  // Up the wall, across the top, down the other side
  crawl(world, dt) {
    const { him, crawls } = world
    const { thing, way } = crawls
    if (!world.things.includes(thing)) {
      him.tilt = 0
      return world.hop(4)
    }
    crawls.far += 19 * dt
    let left = crawls.far
    for (let i = 1; i < way.length; i++) {
      const long = lengthOf(way[i - 1], way[i])
      if (left < long || i === way.length - 1) {
        const t = Math.min(1, left / long)
        const [[a, b], [c, d]] = [way[i - 1], way[i]]
        const x = thing.x + a + (c - a) * t
        him.y = b + (d - b) * t
        // At the edge of the picture it holds on and waits for the ground
        him.x = Math.max(4, crawls.back ? thing.x * 2 + thing.wide - x : x)
        him.tilt = (him.tilt || 0) + (Math.atan2(d - b, c - a) - (him.tilt || 0)) * Math.min(1, dt * 12)
        him.pace = 16
        him.stride += dt * 2.4
        if (left < long) return
      }
      left -= long
    }
    him.y = 0
    him.tilt = 0
    world.do('walk')
  },
  climb(world, dt) {
    const { him, level, crawls } = world
    const half = HALF[level]
    const over = crawl(world, dt, { front: half, back: -half }, [0, 0, 24, 34, 30][level], [0, 0, 17, 22, 20][level])
    him.y = (crawls.front + crawls.back) / 2
    him.tilt = Math.atan2(crawls.front - crawls.back, half * 2)
    if (!over) return
    him.y = him.since > 20 ? him.y : 0
    him.tilt = 0
    world.do('walk')
  },
  // In its shell until it has passed
  hide(world, dt) {
    const { him } = world
    world.rides(dt)
    if (him.does !== 'hide') return
    if ((him.since > 0.7 && !world.things.some((thing) => thing.rolls && thing.x > him.x - 14)) || him.since > 4) world.do('rise')
  }
}

// How high it sits in each of them
const SEAT = [0, 0, 9, 5, 18, 10]
// It stands there as if somebody had left it for the snail: out of the old one, and into the new one
const finds = (near) =>
  function* ({ world, him, story, add, drop, pose, wait, walk, comes, leap, leaves, sign, puff, grow, WOW }) {
    const { level } = story
    const train = level === 5
    const parked = (which) => ({ stride: 0, draw: (to, one, time) => vehicle(world, time, to, false, one, which) })
    const thing = add({ x: him.x + near + 48, side: 1, ...parked(level) })
    yield* walk(0.4, 20)
    yield* comes(thing, near, 24)
    yield* sign(WOW, 0.4)
    yield* wait(0.2)
    if (level > 2) leaves(1, SEAT[level - 1], { side: 1, ...parked(level - 1) })
    if (train) {
      // All along the wagons, up to the front
      world.burst('smoke', thing.x + 8, 24, 9, 24, 24, 1)
      yield* leap({ x: thing.x - 45 }, 0.55, 13, 15)
      yield* leap({ x: thing.x - 25 }, 0.4, 10, 15)
      yield* leap({ x: thing.x - 7 }, 0.5, 13, SEAT[5])
    } else yield* leap(thing, 0.75, 15, SEAT[level])
    him.x = thing.x
    him.y = 0
    drop(thing)
    puff(him.x, SEAT[level] + 6, 8)
    grow(true)
    pose('walk')
    yield* wait(0.5)
    // And off it goes. The old one stays behind
    yield* walk(1.5, 54)
  }

export default {
  id: 5,
  name: 'Snail',
  levels: ['The slowest of all, but it sticks to everything', 'Found a bicycle, and climbs with it', 'Now it goes really fast', 'A monster truck. No rock is too steep', 'All aboard! A whole train'],
  home: 2,
  icon: ['............###.###', '...........#..##..#', '....####...#.###.##', '..##....##..###.###', '.#..####..#..#...#.', '#..#....#..#.#..#..', '#.#..##..#.###..#..', '#.#.#..#.#.#.....#.', '#.#..#.#.#.#.....#.', '#..#...#..#...##.#.', '.#..###..#......#..', '##......##......#..', '#..######......#...', '.##############....'],
  // The slowest of all. A train needs its time to brake, the race car doesn't
  pace: ({ level }) => [[], [6, 16], [4, 23], [2, 38], [3, 27], [7, 21]][level],
  high: (level) => (level === 1 ? 15 : 12),
  head: () => 12,
  tall: (level) => [0, 15, 24, 15, 30, 23][level],
  brakes: ({ level }) => level > 1,
  fall: () => ({ bounce: 0.55, from: 40 }),
  sits: 1.7,
  rises: 0.5,
  sees: ({ level }) => [0, 0, 13, 13, 15, 17][level],
  barrel(world, barrel, until) {
    const { level } = world
    if (level === 5) return until < 0.32 && ram(world, barrel)
    // It stops at the wheel, and then it is a rock like any other
    if (level > 1) {
      if (barrel.x > world.him.x + HALF[level] + 7) return
      barrel.rolls = 0
      return climbs(world)
    }
    if (until < 0.55) world.do('hide')
  },
  meet(world, side, top, thing) {
    const { level, him } = world
    if (level === 5) return ram(world, thing)
    if (level > 1) return climbs(world)
    world.crawls = { thing, way: WAYS[thing.kind], far: 0, back: side < 0 }
    him.tilt = 0
    world.do('crawl')
  },
  // Down from something high: wheel by wheel, too
  edge: (world) => (world.level > 1 ? climbs(world) : world.hop(18)),
  states: STATES,
  stories: { 2: finds(27), 3: finds(33), 4: finds(37), 5: finds(82) },
  along(world, dt) {
    const { him, level } = world
    if (!['crawl', 'climb'].includes(him.does)) him.tilt = 0
    if (level === 1) {
      // Leaves a trail
      if (him.does === 'walk' && world.roll > 2 && world.random() < dt * 7) world.bits.push({ kind: 'dust', x: him.x - him.side * 9, y: 0, vx: 0, vy: 0, life: 1.6 })
      return
    }
    if (level === 5) crushes(world)
    // Without it, the vehicle comes and gets it
    if (rides(world)) world.car = { x: him.x, y: him.y, side: him.side, stride: him.stride }
    else world.car = follows(world, world.car, dt)
    const { car } = world
    if (level === 3 && world.roll > 2 && world.random() < dt * 22) world.bits.push({ kind: 'fire', x: car.x - car.side * 17, y: car.y + 5, vx: -car.side * 26, vy: 2, life: 0.28 })
    if (level === 4 && world.random() < dt * 5) world.bits.push({ kind: 'smoke', x: car.x - car.side * 15, y: car.y + 18, vx: -car.side * 9, vy: 9, life: 0.7 })
    if (level === 5 && world.random() < dt * (world.roll > 2 ? 6 : 1.5)) world.bits.push({ kind: 'smoke', x: car.x + car.side * 8, y: car.y + 24, vx: -car.side * 14, vy: 12, life: 1.2 })
  },

  draw(world, time, to) {
    const { him, level } = world
    const { does, side } = him
    const on = rides(world)
    if (level > 1) vehicle(world, time, to, on)
    if (on) return
    const x = Math.round(him.x)
    const base = world.row(him.y)
    if (['held', 'fly', 'hide'].includes(does) || (does === 'sit' && him.since < 1.6)) {
      // Only the shell, and now and then two eyes
      const middle = [5.5, 5]
      const top = does === 'held' ? world.row(world.hand?.y ?? him.y + this.high(level)) : 0
      const [mx, my] = does === 'held' ? [x + Math.sin(him.swing) * 7, top + Math.cos(him.swing) * 7] : [x, base - 5]
      const wobble = does === 'sit' ? Math.sin(him.since * 14) * 0.45 * Math.max(0, 1 - him.since) : does === 'hide' ? Math.sin(time * 26) * 0.08 : 0
      const turn = does === 'held' ? -him.swing : does === 'fly' ? -him.turn : wobble
      const dots = turned(SHELL, turn, middle, mx, my, side)
      const peeks = (does === 'sit' && him.since > 0.95) || (does === 'held' && Math.abs(him.sway) < 0.5 && him.since > 1)
      if (peeks) dots.push(...dotsOf(PEEK, Math.round(mx) + (side > 0 ? 3 : -9), Math.round(my) - 2))
      return stamp(to, dots)
    }
    const moves = ['walk', 'crawl'].includes(does) && him.pace > 1.5
    const body = does === 'rest' ? SLEEPS : moves ? pick(SNAIL, him.stride * 1.2) : SNAIL[does === 'cheer' || does === 'plant' ? Math.floor(time * 5) & 1 : 0]
    const hop = does === 'cheer' ? Math.round(Math.abs(Math.sin(him.since * 8)) * 3) : 0
    let dots = moved(dotsOf(body, 0, 0), -10, 0)
    if (does === 'rise') dots = dots.filter(([a]) => a < 1 + (him.since / 0.4) * 10)
    stamp(to, onto(dots, him.tilt || 0).map(([a, b, tone]) => [x + side * a, base + b - hop, tone]))
  }
}

// Nothing stops it
function ram(world, thing) {
  world.smash(thing)
  world.shake = 0.2
}

// parked: somewhere without the snail, and of which level it is
function vehicle(world, time, to, on, parked, level = world.level) {
  const { him } = world
  const car = parked || world.car || him
  const { side } = car
  const x = Math.round(car.x)
  const base = world.row(car.y)
  // It celebrates on its springs, and the bicycle with its front wheel up. The wheels stay on the ground
  const glad = him.does === 'cheer' && on ? Math.abs(Math.sin(him.since * 7)) : 0
  const runs = him.does !== 'rest' && !parked
  const shakes = glad ? Math.round(glad * 3) : runs && Math.floor(time * 14) & 1 ? 1 : 0
  const at = (rows, a, b) => moved(dotsOf(rows, 0, 0), a, b)
  const turn = car.stride * 1.4
  const asleep = world.asleep
  const snail = asleep ? SLEEPS : SNAIL[him.does === 'cheer' ? Math.floor(time * 6) & 1 : 0]
  let dots = []
  if (level === 2) {
    // On the saddle, both wheels under it
    const line = (a, b, c, d) => Array.from({ length: 12 }, (_, n) => [Math.round(a + ((c - a) * n) / 11), Math.round(b + ((d - b) * n) / 11), 1])
    dots = [...at(spokes(5, turn), -14, 0), ...at(spokes(5, turn), 5, 0), ...line(-9, -5, -3, -10), ...line(-3, -10, 6, -10), ...line(-9, -5, 0, -4), ...line(0, -4, 6, -10), ...line(10, -5, 7, -12), ...line(-3, -11, -6, -11), ...line(6, -12, 9, -13), ...(on ? at(snail, -11, -9) : [])]
  } else if (level === 3) {
    dots = [...(on ? [...at(SHELL, -9, -7), ...at(asleep ? DRIVER.slice(4) : DRIVER, 2, -7)] : []), ...at(CAR, -16, -2 - shakes), ...at(tire(3.5, turn), -13, 0), ...at(tire(3.5, turn), 6, 0)]
  } else if (level === 4) {
    dots = [...(on ? [...at(SHELL, -14, -20 - shakes), ...at(asleep ? DRIVER.slice(4) : DRIVER, 0, -20 - shakes)] : []), ...at(TRUCK, -16, -11 - shakes), ...at(lugs(7.5, turn * 0.6), -18, 0), ...at(lugs(7.5, turn * 0.6), 3, 0)]
  } else {
    // The locomotive in front, and everybody else behind
    const rod = Math.round(Math.sin(turn * 0.8) * 1.4)
    for (const n of [2, 1]) {
      const left = -14 - n * 20
      const hop = Math.floor(time * 7 + n) & 1 && world.roll > 2 ? 1 : 0
      dots.push(...at(LITTLE, left + 2, -8 - hop), ...at(LITTLE, left + 9, -8 - (hop ? 0 : 1)), ...at(WAGON, left, -3), ...at(tire(2.5, turn), left + 2, 0), ...at(tire(2.5, turn), left + 11, 0), [left + 18, -5, 1], [left + 19, -5, 1])
    }
    dots.push(...(on ? at(asleep ? DRIVER.slice(4) : DRIVER, -12, -10) : []), ...at(ENGINE, -14, -3), ...at(tire(4, turn * 0.8), -13, 0), ...at(tire(3, turn), -3, 0), ...at(tire(3, turn), 4, 0), ...Array.from({ length: 15 }, (_, n) => [-9 + n, -3 + rod, 1]))
  }
  if (level === 2 && glad) dots = onto(dots.map(([a, b, tone]) => [a + 9, b, tone]), glad * 0.4).map(([a, b, tone]) => [a - 9, b, tone])
  stamp(to, onto(dots, on ? him.tilt || 0 : 0).map(([a, b, tone]) => [x + side * a, base + b, tone]))
}
