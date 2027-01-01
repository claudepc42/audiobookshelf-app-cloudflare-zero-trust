import { between, dotsOf, stamp } from '../pen'
import { shade } from './shared'

/* The ghost. Doesn't walk and doesn't climb: it floats, right through everything. Throw it out on one side and it comes back
   on the other. Tiny at first, then with a ship of its own, and in the end it has found a pumpkin. */
const HAT = ['...#####...', '...#####...', '...#####...', '...#:::#...', '...#####...', '###########']
// The face glows. It is cut out, see glow()
const PUMPKIN = [
  '...........##.........',
  '..........###.........',
  '..........##..........',
  '.....####.##.####.....',
  '...##xxxx####xxxx##...',
  '..#xxxx##xxxx##xxxx#..',
  '.#xxxx#xxxxxxxx#xxxx#.',
  '#xxxx#xxxxxxxxxx#xxxx#',
  '#xxx:xx#xxxxxx#xx:xxx#',
  '#xx:::x#xxxxxx#x:::xx#',
  '#x:::::#xxxxxx#:::::x#',
  '#xxxx#xxx::::xxx#xxxx#',
  '#xxxx#xxxx::xxxx#xxxx#',
  '#x:xx#xxxxxxxxxx#xx:x#',
  '#x:::x:xx:xx:xx:x:::x#',
  '#xx::::::::::::::::xx#',
  '.#xx:::x::::::x:::xx#.',
  '..#xx::::::::::::xx#..',
  '...##xx#xxxxxx#xx##...',
  '.....############.....'
]
const SMALL = ['.....##.....', '..##.##.##..', '.#xxx##xxx#.', '#xx:xxxx:xx#', '#x:::xx:::x#', '#xxxxxxxxxx#', '#x:x:xx:x:x#', '#xx::::::xx#', '.#xx::::xx#.', '..########..']
const SAILS = [
  '...............##..............',
  '...............####............',
  '...............#####...........',
  '...............##..............',
  '.........######:########.......',
  '.........#:::::#:::::::#.......',
  '........#::::::#::::::::#......',
  '........#::x:::#::::x::::#.....',
  '........#::::::#::::::::::#....',
  '........#:::::x#:::::::x::#....',
  '........#::::::#::::::::::#....',
  '........#:#::#:#:::#::#:::#....',
  '.........#.##.##.##.##.###.....',
  '...............#...............',
  '...............#...............',
  '...............#...............'
]
const HULL = [
  '##...........................##',
  '####.......................####',
  '#ooo#########################o#',
  '.#oooooooooooooooooooooooooooo#',
  '.#oo##ooo##ooo##ooo##ooo##ooo#.',
  '..#o##ooo##ooo##ooo##ooo##oo#..',
  '...#oooooooooooooooooooooo##...',
  '....#xxxxxxxxxxxxxxxxxxxx#.....',
  '.....####################......'
]
const BOX_EYES = ['##.##', '#:.#:']
const AIR = 5
const TALL = [0, 11, 21, 21, 25, 32]
const SIZE = [null, [9, 9], [13, 14], [13, 14], [13, 13], [19, 12]]

// A sheet with eyes. wide and high in dots, wave: how far along the hem has moved, eyes: open, shut, big
function sheet(wide, high, wave, eyes, mouth) {
  const half = (wide - 1) / 2
  const rows = Array.from({ length: high + 2 }, (_, y) =>
    Array.from({ length: wide }, (__, x) => {
      const u = (x - half) / (half + 0.4)
      const roof = half * (1 - Math.sqrt(Math.max(0, 1 - u * u))) * 0.8
      const hem = high - 1 + Math.round(Math.sin(x * 1.25 + wave) * 1.2)
      if (y < roof - 0.5 || y > hem) return '.'
      return y < roof + 0.6 || y === hem || x === 0 || x === wide - 1 ? '#' : ':'
    })
  )
  const put = (x, y, tone) => rows[y]?.[x] !== undefined && (rows[y][x] = tone)
  const [left, right, up] = [Math.round(wide * 0.45), Math.round(wide * 0.72), Math.round(high * 0.3)]
  // The bigger it is, the bigger its eyes
  const eye = Math.max(2, Math.round(wide / 7))
  ;[left, right].forEach((x) => {
    if (eyes === 'shut') return Array.from({ length: eye }, (_, a) => put(x + a, up + 1, '#'))
    for (let b = 0; b < eye + (eyes === 'big' ? 1 : 0); b++) for (let a = 0; a < eye; a++) put(x + a, up + b, '#')
  })
  if (mouth) for (let b = 0; b < mouth; b++) for (let a = 0; a < (mouth > 1 ? eye + 1 : eye); a++) put(left + 1 + a, up + eye + 1 + b, '#')
  return rows.map((row) => row.join(''))
}

const STATES = {
  // Nothing pulls it down. It drifts, and what goes out on one side comes in on the other
  fly(world, dt) {
    const { him } = world
    him.vx *= 1 - Math.min(1, dt * 1.1)
    him.vy *= 1 - Math.min(1, dt * 1.6)
    him.x += him.vx * dt
    him.y += (him.vy + (AIR - him.y) * 0.25) * dt
    if (him.x < 4.5 && him.vx < 0) him.x = world.wide - 5
    else if (him.x > world.wide - 4.5 && him.vx > 0) him.x = 5
    him.y = between(0, him.y, world.high + 6)
    if (him.since > 1.1 && Math.abs(him.vx) < 16) world.do('sit')
  },
  // Sinks to the ground like a sheet
  sit(world, dt) {
    const { him } = world
    him.x = Math.max(4, him.x - world.roll * dt)
    him.y = Math.max(0, him.y - 46 * dt)
    if (him.y <= 0) him.lies = (him.lies || 0) + dt
    if (him.lies > 0.9) world.do('rise')
  },
  rise(world) {
    const { him } = world
    him.lies = 0
    if (him.since > 0.5) world.do('walk')
  },
  // A look from the pumpkin, and it is one itself
  haunt(world) {
    const { him, haunts } = world
    const { thing } = haunts
    him.x = Math.max(4, him.x)
    if (him.since > 0.3 && !haunts.done) {
      haunts.done = true
      world.burst('smoke', thing.x + thing.wide / 2, thing.high / 2, 11, 36, 14, 0.8)
      Object.assign(thing, { through: true, rolls: 0, becomes: 'pumpkin', x: thing.x + thing.wide / 2 - 6, wide: 12, high: 10 })
    }
    if (him.since > 1) world.do('walk')
  }
}

export default {
  id: 6,
  name: 'Ghost',
  levels: ['Tiny. Floats right through things', 'Bigger, and very polite', 'Two little ones follow', 'A ghost ship. What it sails through comes alive', 'Has found a pumpkin. One look, and everything is one'],
  home: 7,
  icon: ['....#####....', '..##.....##..', '.#.........#.', '.#....##.##.#', '#.....##.##.#', '#...........#', '#......##...#', '#...........#', '#...........#', '#...........#', '#.#..#..#...#', '.#.##.##.###.'],
  solid: false,
  brakes: ({ level }) => level === 4,
  notices: ({ level }) => (level === 5 ? 34 : 22),
  // Hardly ever in a hurry, only the pumpkin is
  pace: ({ level }) => [[], [5, 17], [5, 16], [5, 16], [6, 18], [3, 24]][level],
  high: (level) => TALL[level],
  tall: (level) => [0, 15, 27, 27, 30, 36][level],
  barrel(world, barrel) {
    if (world.level === 5) {
      world.haunts = { thing: barrel }
      world.do('haunt')
    } else if (world.level === 4 && barrel.x < world.him.x + 3) alive(world, barrel)
  },
  meet(world, side, top, thing) {
    if (world.level === 5) {
      if (thing.x - world.him.x > 34) return
      world.haunts = { thing }
      return world.do('haunt')
    }
    if (world.level === 4 && thing.x + thing.wide / 2 < world.him.x) alive(world, thing)
  },
  states: STATES,
  stories: {
    // A hat. It doesn't have to bend down for it
    *2({ him, add, drop, pose, wait, comes, sign, flicker, grow, above, WOW }) {
      const hat = add({ rows: HAT, x: him.x + 58 })
      yield* wait(0.4)
      yield* comes(hat, 14)
      yield* sign(WOW, 0.4)
      hat.free = true
      hat.front = true
      const from = { x: hat.x }
      yield* wait(0.8, (t) => {
        hat.x = from.x + (him.x - from.x) * t + Math.sin(t * Math.PI * 2) * 5
        hat.y = Math.sin(t * Math.PI * 0.7) * 26
      })
      yield* wait(0.25, (t) => (hat.y = 21 - 6 * t))
      yield* flicker(1.3)
      drop(hat)
      grow()
      pose('stand')
      yield* wait(0.6)
      void above
    },
    // Two of them come out of the ground
    *3({ world, him, add, drop, pose, wait, love, grow }) {
      const little = [-1, 1].map((way, n) => add({ x: him.x + way * 17, y: -12, way, free: true, draw: (to, one, time) => stamp(to, dotsOf(sheet(8, 7, time * 6 + n, 'open', 0), Math.round(one.x) - 4, world.row(one.y), -one.way), 4, one.y < 2) }))
      pose('stand')
      yield* wait(0.5)
      yield* wait(1, (t) => little.forEach((one, n) => (one.y = -12 + 20 * Math.max(0, Math.min(1, t * 1.6 - n * 0.6)))))
      // A dance around their big friend
      yield* wait(2, (t) => little.forEach((one, n) => {
        const way = t * Math.PI * 4 + n * Math.PI
        one.x = him.x + Math.cos(way) * 17
        one.y = 9 + Math.sin(way) * 5
        one.front = Math.sin(way) < 0
      }))
      love(him.x - 2, 25)
      grow(true)
      world.friends = little.map(({ x, y }) => ({ x, y }))
      little.forEach(drop)
      yield* wait(0.7)
    },
    // A ship comes out of the mist
    *4({ world, him, add, drop, pose, wait, moves, sign, grow, WOW }) {
      const boat = add({ x: -26, y: 3, free: true, draw: empty(world) })
      pose('stand')
      yield* wait(0.3)
      yield* sign(WOW, 0.4)
      yield* moves(boat, { x: him.x + 11 }, 2)
      yield* wait(0.2)
      yield* wait(0.7, (t) => {
        him.y = Math.sin(t * Math.PI * 0.62) * 9
        boat.x = him.x + 11
      })
      him.x = boat.x
      him.y = 0
      drop(boat)
      grow()
      pose('walk')
      yield* wait(0.9)
    },
    // A pumpkin in the field, and it slips in
    *5({ world, him, story, add, drop, pose, wait, comes, leaves, sign, puff, grow, WOW }) {
      const field = add({ x: him.x + 66, y: 0, draw: (to, one, time) => stamp(to, glow(dotsOf(one.big ? PUMPKIN : SMALL, Math.round(one.x) - (one.big ? 11 : 6) + (one.shakes ? Math.round(Math.sin(time * 50)) : 0), world.row(one.y)), one.lit ? 0 : 1.9)) })
      yield* wait(0.4)
      yield* comes(field, 26)
      yield* sign(WOW, 0.5)
      // It gets off, the ship sails away without it, and in it dives
      field.free = true
      leaves(3, 7, { y: 3, free: true, vx: -24, vy: 1.5, faint: true, draw: empty(world) })
      him.x -= 11
      const from = him.x
      yield* wait(0.8, (t) => {
        him.y = 7 * (1 - t) + Math.sin(t * Math.PI) * 15
        him.x = from + (field.x - from) * t
      })
      story.gone = true
      field.shakes = true
      yield* wait(0.8)
      field.lit = true
      yield* wait(0.5)
      field.big = true
      puff(field.x, 8, 10)
      yield* wait(0.6)
      field.shakes = false
      // And up it comes
      yield* wait(0.8, (t) => (field.y = 13 * t))
      him.y = 0
      story.gone = false
      drop(field)
      grow()
      pose('cheer')
      yield* wait(0.9)
    }
  },
  along(world, dt) {
    const { him, level } = world
    if (level < 3) return
    if (!world.friends) world.friends = [0, 1].map(() => ({ x: him.x - 14, y: 8 }))
    world.friends.forEach((one, n) => {
      const quick = Math.min(1, dt * (2.2 - n * 0.7))
      one.x += (him.x - him.side * [0, 0, 0, 14, 22, 21][level] - him.side * n * [0, 0, 0, 11, 11, 14][level] - one.x) * quick
      one.y += (Math.max(2, him.y + 6 + Math.sin(world.way * 0.12 + him.since * 2.2 + n * 2) * 3) - one.y) * quick
    })
  },

  draw(world, time, to) {
    const { side } = world.him
    const { level } = world
    // At the end they have pumpkins, too
    ;(world.friends || []).slice().reverse().forEach((one, n) => stamp(to, level === 5 ? glow(dotsOf(SMALL, Math.round(one.x) - 6, world.row(one.y), side), time + n) : dotsOf(sheet(8, 7, time * 6 + n, 'open', 0), Math.round(one.x) - 4, world.row(one.y), side)))
    itself(world, time, to)
  },
  // Things with eyes, and things on the run
  thing(to, thing, x, y, time) {
    if (thing.becomes) return stamp(to, glow(dotsOf(SMALL, x, y - (time % 0.8 < 0.25 ? 3 : 0)), time))
    if (thing.alive) stamp(to, dotsOf(BOX_EYES, x + Math.round(thing.wide / 2) - 2, y - Math.min(9, thing.high - 4)))
    if (!thing.scared) return
    stamp(to, dotsOf(BOX_EYES, x + Math.round(thing.wide / 2) - 1, y - Math.min(9, thing.high - 4)))
    const run = Math.floor(time * 14) & 1
    stamp(to, [[x + 3 + (run ? 0 : 2), y + 1, 1], [x + 3 + (run ? -1 : 3), y + 2, 1], [x + thing.wide - 4 - (run ? 0 : 2), y + 1, 1], [x + thing.wide - 4 + (run ? 1 : -1), y + 2, 1]])
  }
}
// A ship without anybody on it
const empty = (world) => (to, one) => stamp(to, [...dotsOf(SAILS, Math.round(one.x) - 15, world.row(one.y) - 7), ...dotsOf(HULL, Math.round(one.x) - 15, world.row(one.y))], 4, one.faint || one.x < 12)
// The light inside flickers
const glow = (dots, time) => (Math.sin(time * 17) + Math.sin(time * 7.3) > 1.1 ? dots.map(([x, y, tone]) => [x, y, tone === 4 ? 3 : tone]) : dots)

function alive(world, thing) {
  if (thing.alive) return
  Object.assign(thing, { alive: true, through: true, rolls: 0, lifts: 1 })
  world.burst('spark', thing.x + thing.wide / 2, 8, 6, 30, 14, 0.7)
}

function itself(world, time, to) {
  const { him, level } = world
  const { does, side } = him
  const [wide, high] = SIZE[level]
  const reach = level === 4 ? 15 : wide / 2
  const behind = world.things.some((thing) => !thing.lifts && !thing.scared && thing.x < him.x + reach && thing.x + thing.wide > him.x - reach)
  const asleep = world.asleep || (does === 'rest' && him.since > 3)
  const x = Math.round(him.x)
  if (does === 'held') {
    // Gets longer and thinner the more you pull
    const pull = Math.min(9, Math.abs(him.sway) * 1.4 + Math.abs(world.hand?.vy || 0) * 0.03 + 2)
    const top = world.row(world.hand?.y ?? him.y + TALL[level])
    const slim = wide - (level > 1 ? 2 : 0)
    const rows = sheet(slim, high + Math.round(pull), time * 9, 'big', 2)
    return stamp(to, dotsOf(rows, 0, 0, side).map(([a, b, tone]) => {
      const down = b + rows.length - 1
      const thin = down < high / 3 ? 0.45 + (down / (high / 3)) * 0.55 : 1
      return [Math.round(him.x + (a - slim / 2) * thin + Math.sin(him.swing) * down), top + Math.round(down * Math.cos(him.swing)), tone]
    }))
  }
  const down = ['sit', 'rest', 'rise'].includes(does)
  const float = down ? 0 : (level === 5 ? 3 : AIR) + Math.sin(time * 2.6) * 1.6
  const flat = does === 'sit' ? between(0, (him.lies || 0) * 5, 1) : does === 'rise' ? 1 - between(0, him.since / 0.45, 1) : 0
  const boo = does === 'cheer' || (does === 'haunt' && him.since > 0.15) ? 1 : 0
  const shiver = boo ? Math.round(Math.sin(time * 40)) : 0
  const faint = behind && does === 'walk'
  if (!down) shade(to, world, him.x, [0, 3, 5, 5, 13, 7][level])
  if (level === 4 && !down && does !== 'fly') {
    // At the wheel of the ship, which rolls with the waves
    const rock = Math.sin(time * 1.7)
    const base = world.row(him.y + float * 0.7) - (boo ? Math.round(Math.abs(Math.sin(him.since * 7)) * 4) : 0)
    const crew = sheet(9, 9, time * 5, boo ? 'big' : 'open', boo ? 2 : 1)
    const place = x - side * 11
    const all = [...dotsOf(SAILS, x - 15, base - 7, side), ...dotsOf(crew, place - 4, base - 6, side), ...dotsOf(HAT, place - 5, base - 5 - crew.length), ...dotsOf(HULL, x - 15, base, side)]
    return stamp(to, all.map(([a, b, tone]) => [a, b + Math.round(((a - x) / 16) * rock), tone]), 4, faint)
  }
  if (level === 5) return pumpkin(world, time, to, { x, float, flat, boo, asleep, shiver, faint })
  const w = wide + Math.round(flat * wide * 0.5) + boo * 4
  const h = Math.max(3, high - Math.round(flat * (high - 4)) + boo * 4)
  const rows = sheet(w, h, time * (him.pace > 14 ? 9 : 5), asleep ? 'shut' : boo ? 'big' : 'open', flat > 0.5 ? 0 : boo ? 4 : 1)
  const base = world.row(him.y + float)
  const dots = dotsOf(rows, x - Math.floor(w / 2) + shiver, base, side)
  // Very polite: a hat is lifted when you go through somebody's box
  const greets = faint ? 3 + Math.round(Math.sin(time * 5)) : 0
  if (flat < 0.4 && level > 1) dots.push(...dotsOf(HAT, x - 5 + shiver, base - rows.length + 1 - greets))
  stamp(to, dots, 4, faint)
}

// A big glowing head, and below it a dark cloak that blows about
function pumpkin(world, time, to, { x, float, flat, boo, asleep, shiver, faint }) {
  const { him } = world
  const { side } = him
  const base = world.row(him.y + float)
  const high = Math.max(2, Math.round(14 * (1 - flat)))
  const cloak = []
  for (let y = 0; y < high; y++) {
    // Narrow at the neck, wide and torn at the hem, blown to the back
    const half = 5 + (y / 13) * 7
    const blown = -side * Math.round((y / 13) ** 2 * (him.pace > 14 ? 6 : 3))
    for (let a = -Math.round(half); a <= half; a++) {
      const torn = high - 1 - Math.abs(Math.round(Math.sin((a + time * 5) * 0.9) * 2.4))
      if (y > torn && y > 8) continue
      cloak.push([x + a + blown + shiver, base - high + 1 + y, (a + 30) % 6 === 0 && y > 3 ? 2 : 1])
    }
  }
  // Two hands reach out
  const reach = boo ? 5 : Math.round(Math.sin(time * 2.2) * 1.5)
  const hands = high > 8 ? [[-13, 1], [11, -1]].flatMap(([a, way]) => dotsOf(['.#.#', '####', '.###'], x + a + shiver, base - high + 6 - (way > 0 ? reach : -reach) - boo * 3, way)) : []
  const nods = Math.round(Math.sin(time * 1.6))
  const rows = asleep ? PUMPKIN.map((row, y) => (y > 7 && y < 13 ? row.replace(/:/g, 'x') : row)) : PUMPKIN
  const face = glow(dotsOf(rows, x - 11 + shiver + (boo ? 0 : side), base - high + 4 + nods + Math.round(flat * 3), side), boo ? 0 : time)
  stamp(to, [...cloak, ...hands], 4, faint)
  stamp(to, face, 4, faint)
}
