import { between, dotsOf, hung, moved, pick, set, stamp, turned } from '../pen'
import { runs, shade } from './shared'

/* The duck. A chick at first. Flaps over things and loses a few feathers, and never falls: it flutters down. Later it finds
   better ways to fly. */
const CHICK = ['.....###..', '....#####.', '....##:##.', '....####oo', '#...####..', '#########.', '.########.', '.#######..', '..#####...']
const CHICK_FEET = [['...o..o...'], ['....oo....']]
const CHICK_WING = [['#....', '##...', '.###.', '..###'], ['.....', '.....', '#####', '.###.']]

const BODY = ['#........###.', '##......#####', '####.########', '.############', '.###xxxxx###.', '..###xxx###..', '...#######...']
const BARE = ['#........###.', '##......#####', '####.########', '.############', '.###########.', '..#########..', '...#######...']
const HEAD = ['.####...', '######..', '###:##..', '######oo', '#####ooo', '.####...']
const SHUT = ['.####...', '######..', '######..', '###::#oo', '#####ooo', '.####...']
const FEET = [['....o....o...', '....oo...oo..'], ['.....o..o....', '.....oo.oo...'], ['......oo.....', '......oooo...'], ['.....o..o....', '.....oo.oo...']]
const WING = [
  ['##......', '###.....', '.####...', '.#####..', '..#####.', '...####.'],
  ['........', '........', '########', '.#######', '..#####.', '........'],
  ['........', '........', '...####.', '..#####.', '.#####..', '.###....', '##......']
]
const CAP = ['...####...', '..#::::#..', '.#::##::#.', '##########', '...#######']
const LITTLE = [['....##..', '...#:##.', '...####o', '#..###..', '#######.', '.#####..', '..o.o...'], ['....##..', '...#:##.', '...####o', '#..###..', '#######.', '.#####..', '...oo...']]
const GOGGLES = ['...:::', 'oo:##:', '..:##:', '...:::']

// A small plane with an open cockpit
const PLANE = [
  '##............................',
  '#o#...........................',
  '#oo#..........................',
  '#ooo#....##........##.........',
  '#oooo#####oo######oo#####.....',
  '#oooooooooooooooooooooooo##...',
  '##oo::oo::oo::ooooooooooooo#..',
  '.##oooooo#############ooooo##.',
  '...###ooo#xxxxxxxxxxx#ooooo##.',
  '......####xxxxxxxxxxx######...',
  '..........############........',
  '............#......#..........',
  '...........###....###.........',
  '...........###....###.........'
]
const PROPELLER = [['#', '#', '#', '#', '#', '#', '#', '#', '#', '#', '#'], ['.', '.', '.', '#', '#', '#', '#', '#', '.', '.', '.']]
const UFO = [
  '...........#######...........',
  '........###:::::::###........',
  '.......#:::::::::::::#.......',
  '......#:::::::::::::::#......',
  '......#:::::::::::::::#......',
  '......#:::::::::::::::#......',
  '...#######################...',
  '.##ooooooooooooooooooooooo##.',
  '#oo..oo..oo..oo..oo..oo..ooo#',
  '#ooooooooooooooooooooooooooo#',
  '.##xxxxxxxxxxxxxxxxxxxxxxx##.',
  '...#######################...',
  '.......####.......####.......'
]
const SAUCER = ['...###...', '..#:#:#..', '..#:::#..', '#########', '#o#o#o#o#', '.#######.']

const NEST = ['..##..##..##..', '.#::##::##::#.', '.#::##::##::#.', '#o##oo##oo##o#', '.#oxoxoxoxox#.', '..##########..']
const CRACKED = ['..#....#...#..', '.#:#..#:#.#:#.', '.#::##::##::#.', '#o##oo##oo##o#', '.#oxoxoxoxox#.', '..##########..']
const flies = (level) => (level === 4 ? 6 : level === 5 ? 11 : 0)

// A plane without anybody in it
const empty = (world) => (to, one) => stamp(to, [...dotsOf(PLANE, Math.round(one.x) - 15, world.row(one.y)), ...dotsOf(PROPELLER[0], Math.round(one.x) + 14, world.row(one.y) - 3)])

const STATES = {
  // Up, over it, and down again. As a chick it needs a rest on top, later it stays up there
  flutter(world, dt) {
    const { him, level } = world
    const way = world.over
    const quick = [0, 22, 40, 40, 46, 46][level]
    const here = Math.max(world.floor(him.x - (level > 3 ? 15 : 6)), world.floor(him.x), world.floor(him.x + (level > 3 ? 15 : 8)))
    if (way.up) {
      const wants = way.top + (level < 4 ? 3 : 1)
      him.y = Math.min(wants, him.y + quick * dt)
      if (level < 4 && world.random() < dt * (level === 1 ? 7 : 2.5)) world.burst('feather', him.x, him.y + 6, 1, 30, 6, 1.3)
      if (him.y >= wants) way.there = true
    }
    if (way.there) {
      if (way.up && level === 1 && him.y > here) him.x += 13 * dt
      // A barrel has rolled on before a chick could rest on it
      const ahead = world.things.includes(way.thing) && way.thing.x + way.thing.wide > him.x
      way.up = level === 1 ? here < way.top && ahead : here > 0
      if (!way.up) him.y = Math.max(world.floor(him.x), him.y - (level === 1 ? 30 : 38) * dt)
      if (!way.up && him.y <= world.floor(him.x)) {
        if (level < 4) world.dust(him.x, him.y, 2, 6)
        return world.do('walk')
      }
    }
    him.x += between(-3, (world.target - him.x) * 1.5, 9) * dt
    if (him.since > 14) world.do('walk')
  },
  // Stops above it, and up it goes
  beam(world, dt) {
    const { him, over } = world
    const { thing } = over
    const gone = !world.things.includes(thing)
    const middle = thing.x + thing.wide / 2
    him.y = gone ? Math.max(0, him.y - 40 * dt) : Math.min(thing.high - 3, him.y + 52 * dt)
    if (!gone) him.x += between(-30, (middle - him.x) * 5, 30) * dt
    over.on = !gone && Math.abs(middle - him.x) < 4 && him.y >= thing.high - 4
    if (over.on) {
      thing.through = true
      thing.rolls = 0
      thing.pulled = (thing.pulled || 0) + dt
      if (thing.pulled > 0.35) thing.y += (thing.y + 8) * dt * 2.6
      if (thing.y > him.y + 9) {
        world.gone(thing)
        world.burst('star', him.x, him.y + 15, 8, 60, 30, 0.8)
      }
    }
    if ((gone && him.y <= 0) || him.since > 12) world.do('walk')
  }
}
const takeOff = (world, top, thing) => {
  world.over = { top, thing, up: true }
  world.do(world.level === 5 ? 'beam' : 'flutter')
}

export default {
  id: 2,
  name: 'Duck',
  levels: ['Just a chick. Flaps over things, and has to rest on top', 'All grown up, and a captain', 'Three little ones come along', 'Got a pilot’s license', 'Where did it get the UFO?'],
  home: 3,
  icon: ['.........####...', '........######..', '........###:##..', '........######oo', '........#####ooo', '#........####...', '##......#####...', '####.########...', '.############...', '.###########....', '..#########.....', '...#######......', '.....#..#.......', '.....##.##......'],
  // Small steps. The plane can't fly as slowly as the UFO, which nearly stands still
  pace: ({ level }) => [[], [7, 18], [6, 17], [6, 17], [5, 33], [1, 40]][level],
  high: (level) => [0, 10, 19, 19, 21, 25][level],
  head: (level) => [0, 10, 15, 15, 15, 15][level],
  tall: (level) => [0, 10, 18, 18, 24, 26][level],
  sits: 1.2,
  fall: () => ({ pull: 0.32, most: 34, from: 999, drag: 1.2, up: 70 }),
  sees: ({ level }) => [0, 7, 9, 9, 24, 34][level],
  brakes: ({ level }) => level > 3,
  barrel: (world, barrel, until) => until < [0, 0.75, 0.5, 0.5, 0.9, 1][world.level] && takeOff(world, 12, barrel),
  meet: (world, side, top, thing) => takeOff(world, world.level > 3 ? thing.high : top, thing),
  edge: (world) => {
    world.over = { top: 0, up: false, there: true }
    world.do('flutter')
  },
  states: STATES,
  stories: {
    // A cap far too big for a chick. It grows into it
    *2({ him, story, add, drop, pose, wait, comes, leap, sign, puff, grow, flicker, WOW }) {
      const cap = add({ rows: CAP, x: him.x + 58, front: true })
      yield* wait(0.4)
      yield* comes(cap, 14)
      yield* sign(WOW, 0.4)
      yield* leap(cap, 0.5, 11)
      // Nothing of it can be seen any more, only the cap runs about
      story.gone = true
      yield* wait(1.3, (t) => {
        cap.free = true
        cap.x = him.x + Math.sin(t * Math.PI * 4) * 6
        cap.y = 1 + Math.abs(Math.sin(t * Math.PI * 8)) * 3
      })
      yield* wait(0.3)
      story.gone = false
      drop(cap)
      puff()
      yield* flicker(1.2)
      grow()
      pose('cheer')
      yield* wait(0.5)
    },
    // Three eggs in a nest. They only have to be kept warm for a moment
    *3({ world, him, add, drop, pose, wait, comes, leap, love, puff, grow }) {
      const nest = add({ rows: NEST, x: him.x + 62 })
      yield* wait(0.3)
      yield* comes(nest, 20)
      yield* leap(nest, 0.6, 12, 5)
      pose('sit')
      world.story.since = 1
      yield* wait(1.5, (t) => {
        world.story.since = 1
        if (t > 0.5 && !nest.warm) {
          nest.warm = true
          love(him.x - 2, 21)
        }
      })
      // It moves!
      yield* leap(null, 0.45, 10, 0)
      nest.free = true
      const from = nest.x
      yield* wait(0.25, (t) => (nest.x = from + 17 * t))
      yield* wait(1, (t) => (nest.x = from + 17 + Math.round(Math.sin(t * 60)) * (t > 0.3 ? 1 : 0)))
      nest.rows = CRACKED
      puff(nest.x, 5, 8)
      grow(true)
      world.friends = [0, 1, 2].map((n) => ({ x: nest.x - 5 + n * 5, y: 6, vy: 50 + n * 14, side: -1, stride: n }))
      pose('cheer')
      yield* wait(1.3)
      drop(nest)
    },
    // A plane, and nobody in it
    *4({ world, him, story, add, drop, pose, wait, comes, leap, sign, grow, WOW }) {
      const plane = add({ x: him.x + 76, draw: empty(world) })
      yield* wait(0.3)
      yield* comes(plane, 27)
      yield* sign(WOW, 0.4)
      yield* leap(plane, 0.75, 20, 8)
      him.y = -6
      drop(plane)
      grow()
      pose('walk')
      yield* wait(0.5)
      yield* wait(0.9, (t) => (him.y = -6 * (1 - t)))
      void story
    },
    // A light in the sky, and up they go, one after the other
    *5({ world, him, story, add, drop, pose, wait, moves, leaves, sign, grow, WOW }) {
      const ufo = add({ x: him.x + 44, y: world.high + 14, free: true, front: true, draw: (to, one, time) => ship(world, to, time, Math.round(one.x), world.row(one.y), { on: one.on, side: 1 }) })
      yield* wait(0.4)
      yield* moves(ufo, { x: him.x, y: Math.min(27, world.high - 18) }, 1.3)
      yield* sign(WOW, 0.35)
      ufo.on = true
      yield* wait(0.4)
      // Out of the plane. That comes down by itself
      const plane = leaves(4, 8, { y: 6, draw: empty(world) })
      story.still = true
      pose('fly')
      yield* wait(1, (t) => {
        plane.y = 6 * (1 - t)
        him.y = 8 + t * t * (ufo.y - 6)
      })
      story.gone = true
      const kids = world.friends.map((one, n) => add({ x: one.x, y: 0, from: one.x, n, free: true, stride: 0 }))
      world.friends = []
      kids.forEach((one) => (one.draw = (to, { x, y, stride }) => stamp(to, dotsOf(pick(LITTLE, stride), Math.round(x) - 4, world.row(y)))))
      yield* wait(1.5, (t, dt) => kids.forEach((one) => {
        // They run below the light, and it takes them along
        const now = between(0, t * 2.4 - one.n * 0.5, 1.4)
        one.stride += dt * 14
        one.x = one.from + (ufo.x - one.from) * Math.min(1, now / 0.6)
        one.y = now > 0.6 ? ((now - 0.6) / 0.8) ** 2 * (ufo.y + 2) : 0
        one.hidden = now >= 1.4
      }))
      kids.forEach(drop)
      ufo.on = false
      world.burst('star', ufo.x, ufo.y + 14, 10, 80, 40, 0.8)
      yield* wait(0.3)
      him.x = ufo.x
      him.y = ufo.y - 11
      drop(ufo)
      story.gone = story.still = false
      grow(true)
      // Everybody got one
      world.friends = [0, 1, 2].map(() => ({ x: him.x, y: him.y + 12 }))
      pose('walk')
      yield* wait(1, (t) => (him.y = (ufo.y - 11) * (1 - t)))
    }
  },
  along(world, dt) {
    const { level, him } = world
    if (level < 3) return
    world.friends = world.friends || [null, null, null]
    if (level < 5) world.friends = world.friends.map((one, n) => runs(world, one, dt, { behind: (level === 4 ? 23 : 15) + n * 10, jump: 30, quick: 2.2 - n * 0.3 }))
    else {
      // Everybody has one
      world.friends = world.friends.map((one, n) => {
        const me = one || { x: him.x - 20, y: 6 }
        me.x += (him.x - him.side * (22 + n * 11) - me.x) * Math.min(1, dt * (2.4 - n * 0.5))
        me.y += (him.y + 9 + n * 3 + Math.sin(world.way * 0.1 + him.since * 2.4 + n * 2) * 3 - me.y) * Math.min(1, dt * 3)
        return me
      })
    }
  },

  draw(world, time, to) {
    const { him, level } = world
    const { does, side } = him
    const free = ['held', 'fly', 'sit', 'rise'].includes(does)
    ;(world.friends || []).slice().reverse().forEach((one) => stamp(to, dotsOf(level === 5 ? SAUCER : pick(LITTLE, one.stride * 1.8), Math.round(one.x) - 4, world.row(one.y), one.side || side)))
    if (level === 1) return chick(world, time, to)
    if (level > 3 && !free) return vehicle(world, time, to)

    const flying = ['flutter', 'fly', 'held'].includes(does) || (does === 'hop' && him.y > 1)
    const sitting = ['sit', 'rest'].includes(does)
    const step = Math.floor(him.stride * 2)
    // Waddles: from one foot to the other
    const tilt = does === 'walk' && him.pace > 1.5 ? [0, 1, 0, -1][step & 3] : 0
    const feet = !flying && !sitting ? 2 : 0
    const base = world.row(him.y) - (does === 'cheer' ? Math.round(Math.abs(Math.sin(him.since * 10)) * 5) : 0)
    const left = Math.round(him.x) - 7
    if (does === 'held') {
      // By the head, and the neck gets longer and longer
      const top = world.row(world.hand?.y ?? him.y + 19)
      const long = 3 + Math.round(Math.min(5, Math.abs(him.sway)) + Math.abs(Math.sin(time * 6)))
      const neck = Array.from({ length: long }, (_, y) => [[8, top + 5 + y, 1], [9, top + 5 + y, 1], [10, top + 5 + y, 1]]).flat()
      const all = [...neck, ...dotsOf(BARE, 0, top + 10 + long), ...dotsOf(pick(WING, time * 11), 1, top + 8 + long), ...dotsOf(FEET[Math.floor(time * 8) & 1 ? 0 : 2], 0, top + 12 + long), ...dotsOf(HEAD, 6, top + 5)]
      return stamp(to, hung(all.map(([x, y, tone]) => [Math.round(him.x) + (side > 0 ? x - 9 : 9 - x), y, tone]), top, him.swing))
    }
    const asleep = world.asleep
    const pecks = does === 'plant' ? (him.since < 0.4 ? [3, 3] : [4, 7]) : [0, 0]
    const all = []
    if (feet) all.push(...dotsOf(FEET[step & 3], 0, 0))
    all.push(...dotsOf(flying || does === 'cheer' ? BARE : BODY, 0, -feet))
    const [hx, hy] = [7 + tilt + pecks[0], -feet - 5 - (does === 'flutter' ? 1 : 0) + pecks[1]]
    if (asleep) all.push(...dotsOf(SHUT, 1, -feet - 5, -1))
    else if (does === 'cheer') all.push(...moved(turned(HEAD, -Math.PI / 2, [3, 5], 0, 0), 10, -feet - 6))
    else all.push(...dotsOf(does === 'sit' && him.since % 0.5 < 0.25 ? SHUT : HEAD, hx, hy))
    if (flying || does === 'cheer') all.push(...dotsOf(pick(WING, time * (does === 'flutter' ? 9 : 13)), 1, -feet - 1))
    if (!asleep && does !== 'cheer') {
      if (level < 4) all.push(...dotsOf(CAP, hx - 1, hy - 5))
      else all.push(...dotsOf(GOGGLES, hx - 1, hy - 2))
    }
    stamp(to, all.map(([x, y, tone]) => [side > 0 ? left + x : left + 14 - x, base + y, tone]))
  }
}

function chick(world, time, to) {
  const { him } = world
  const { does, side } = him
  const x = Math.round(him.x) - 5
  const up = ['flutter', 'fly', 'held', 'cheer', 'hop'].includes(does)
  const jump = does === 'cheer' ? Math.round(Math.abs(Math.sin(him.since * 11)) * 5) : 0
  const base = world.row(him.y) - jump
  const down = ['sit', 'rest'].includes(does)
  const body = world.asleep || (does === 'sit' && him.since < 0.8) ? CHICK.map((row) => row.replace('##:##', '#####')) : CHICK
  const dots = [...(down ? [] : dotsOf(does === 'held' ? pick(CHICK_FEET, time * 9) : pick(CHICK_FEET, him.stride * 2.6), x, base, side)), ...dotsOf(body, x, base - (down ? 0 : 1), side)]
  if (up) dots.push(...dotsOf(pick(CHICK_WING, time * 14), side > 0 ? x + 1 : x + 4, base - 4, side))
  if (does !== 'held') return stamp(to, dots)
  const top = world.row(world.hand?.y ?? him.y + 10)
  stamp(to, hung(moved(dots, -side * 2, top - (base - 9)), top, him.swing))
}

// In the plane or in the UFO, with only the head to be seen
function vehicle(world, time, to) {
  const { him, level, over } = world
  const { does, side } = him
  const x = Math.round(him.x)
  const parked = does === 'rest'
  const float = parked ? 0 : flies(level) + Math.sin(time * 2.4) * 1.6
  if (!parked) shade(to, world, him.x, level === 5 ? 12 : 10)
  const base = world.row(him.y + float) - (does === 'cheer' ? Math.round(Math.abs(Math.sin(him.since * 6)) * 5) : 0)
  const head = world.asleep ? SHUT : HEAD
  if (level === 4) {
    const wide = PLANE[0].length
    const nose = does === 'flutter' && over?.up && !over.there ? -0.28 : does === 'cheer' ? Math.sin(him.since * 8) * 0.25 : 0
    const all = [...dotsOf(head, 11, -9), ...dotsOf(GOGGLES, 10, -11), ...dotsOf(PLANE, 0, 0), ...dotsOf(PROPELLER[parked ? 0 : Math.floor(time * 22) & 1], wide - 1, -3)]
    const [c, s] = [Math.cos(nose), Math.sin(nose)]
    const seen = new Map()
    all.forEach(([a, b, tone]) => {
      const [u, v] = [a - wide / 2, b + 6]
      seen.set(`${Math.round(u * c - v * s)},${Math.round(u * s + v * c)}`, tone)
    })
    return stamp(to, [...seen].map(([at, tone]) => {
      const [u, v] = at.split(',').map(Number)
      return [x + side * u, base - 6 + v, tone]
    }))
  }
  ship(world, to, time, x, base, { on: does === 'beam' && over?.on, side, head })
}

function ship(world, to, time, x, base, { on, side, head }) {
  // The beam first, behind everything
  if (on) {
    const ground = world.row(-1)
    for (let y = base + 1; y < ground; y++) {
      const half = 5 + (y - base) * 0.45
      for (let a = -Math.round(half); a <= half; a++) if ((x + a + y + Math.floor(time * 20)) % 2 === 0) set(to, x + a, y, 4)
    }
  }
  const lights = Math.floor(time * 5)
  const rows = UFO.map((row, y) => (y === 8 ? row.replace(/\.\./g, (_, n) => (((n >> 2) + lights) % 2 ? '::' : '##')) : row))
  stamp(to, [...dotsOf(rows, x - 14, base), ...(head ? dotsOf(head, x - (side > 0 ? 4 : 3), base - 7, side) : [])])
}
