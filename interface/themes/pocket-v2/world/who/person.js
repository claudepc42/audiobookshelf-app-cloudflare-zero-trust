import { POSES } from '../poses'
import { BOARD, DOG } from '../things'
import { between, dotsOf, hung, moved, pick, round, stamp, turned } from '../pen'
import { blow, cloth, crawl, onto, onWheels, runs } from './shared'

/* The little guy. Climbs over things, later turns a somersault over them, or his cape is a parachute, or the skateboard turns
   over in the air. In the end he has a motorcycle, and the dog has the sidecar. */
// The cape, when he comes down on it
const OPEN = ['......#######......', '...###ooooooo###...', '..#oooo#ooo#oooo#..', '.#oooo#ooooo#oooo#.', '#oooo#oooooooo#ooo#'.slice(0, 19), '#####.#######.#####', '.#.....#...#.....#.', '..#....#...#....#..', '...#............#..'.slice(0, 19)]
const HEAD = ['...####.', '..######', '.##:####', '###:##:#', '###:####', '.##:###.', '...####.']
const ASLEEP = ['...####.', '..######', '.##:####', '###:####', '###:##::', '.##:###.', '...####.']
// The motorcycle without its wheels, he on it, and the sidecar with the dog
const BIKE = ['................##......', '...............##.......', '...........####.........', '.####....#######:.......', '#######.########::......', '.###############:.......', '...###ooooooo###........', '...###o##o##o#.##.......', '.....#########..#.......']
const RIDER = ['..#####......', '.#######.....', '.##########..', '.####..#####.', '.#####.......', '..#######....', '....######...', '.......##....']
const SIDECAR = ['.............', '##...........', '###........##', '############o', '#ooooooooooo#', '#ooooooooooo#', '.##ooooooo##.', '...#######...']
const PUP = [['.##...', '####..', '##:##.', '######', '.####.', '.###..'], ['##....', '.###..', '##:##.', '######', '.####.', '.###..']]
// How far its wheels are ahead of him: the front one, the back one, and that of the sidecar
const WHEELS = { front: 15, back: -1, beside: -12 }
const climbs = (world) => {
  onWheels(world, WHEELS)
  world.do('drive')
}
const tire = (turn) => round(4.5, turn, (a, b, far) => (far > 4.6 ? '' : far > 2.6 ? '#' : far < 0.9 ? '#' : Math.abs(a) < 0.6 ? '#' : ':'))
const LYING = ['....###.........', '..##ooo####.....', '.#oooooooooo##..', '#ooo#oooo#ooooo#', '################']
const skates = (world) => world.level === 4 && ['walk', 'hop'].includes(world.him.does)
const opens = ({ level, him, story }) => level === 3 && him.does === 'hop' && him.vy < 0 && him.y > 2 && !story
const drives = (world) => world.level === 5 && !['held', 'fly', 'sit', 'rise'].includes(world.him.does)

function poseOf(world, time) {
  const { him } = world
  switch (him.does) {
    case 'walk':
      if (world.level === 4) return world.playing && time % 2.4 < 0.4 ? POSES.walk[0] : world.playing || him.pace > 3 ? POSES.ride[0] : pick(POSES.stand, time * 1.6)
      if (Math.abs(world.target - him.x) > 1.2 && him.pace > Math.max(9, world.roll * 1.6)) return pick(POSES.run, him.stride * 1.5)
      return him.pace > 1.5 ? pick(POSES.walk, him.stride * 2) : pick(POSES.stand, time * 1.6)
    case 'flip':
      return POSES.jump[1]
    case 'hop':
      return opens(world) ? POSES.cheer[0] : POSES.jump[him.vy > -8 ? 0 : 1]
    case 'climb':
      return POSES.climb[him.reach || 0]
    case 'held':
      return pick(POSES.hang, time * 7)
    case 'fly':
      return POSES.fly[0]
    case 'plant':
      return POSES.plant[him.since > 0.4 ? 1 : 0]
    case 'cheer':
      return pick(POSES.cheer, him.since * 6)
    default:
      return (POSES[him.does] || POSES.stand)[0]
  }
}

// Once around while he is in the air
function flips(world) {
  const { him, FALL } = world
  Object.assign(him, { turn: 0, spin: (Math.PI * FALL) / him.vy })
  world.do('flip')
}

// Where the part of a thing with this height begins, seen from the side he comes from
function edge(world, thing, top, side) {
  for (let i = side > 0 ? 0 : thing.wide; side > 0 ? i <= thing.wide : i >= 0; i += side) if (world.floor(thing.x + i) >= top) return i
  return 0
}

export default {
  id: 1,
  name: 'Little guy',
  levels: ['Climbs over things. Barrels can knock him over', 'Not alone any more: a dog. Turns somersaults', 'A cape, and it is a parachute, too', 'A skateboard on top of that', 'A motorcycle, and the dog has the sidecar'],
  home: 0,
  icon: ['....####.....', '...######....', '..##.####....', '.###.##.#....', '.###.####....', '..##.###.....', '....####.....', '...#####.....', '..#######.#..', '.##.####.##..', '.#..#####....', '....#####....', '...###.###...', '..###...##...', '###......##..', '##.......###.'],
  // Strolls and jogs, lets the board roll out, and the motorcycle is the quickest way
  pace: ({ level }) => [[], [5, 23], [5, 23], [5, 24], [4, 29], [2, 36]][level],
  high: () => 17,
  tall: (level) => (level < 4 ? 16 : level === 4 ? 20 : 23),
  neck({ him, hand, level }) {
    if (level === 5 && !['held', 'fly', 'sit', 'rise'].includes(him.does)) return { x: him.x, y: him.y + 15 }
    if (him.does === 'held' && hand) return { x: hand.x - him.side * 2 + Math.sin(him.swing) * 8, y: hand.y - Math.cos(him.swing) * 8 }
    return { x: him.x - him.side * 2, y: him.y + (['sit', 'rest', 'rise'].includes(him.does) ? 8 : 10) }
  },
  clumsy: 1,

  barrel(world, barrel, until) {
    // It stops at the front wheel, and then it is a rock like any other
    if (world.level === 5) {
      if (barrel.x > world.him.x + WHEELS.front + 7) return
      barrel.rolls = 0
      return climbs(world)
    }
    if (!barrel.trips && until < 0.22) {
      world.hop(76)
      return world.level === 2 && flips(world)
    }
    if (barrel.trips && until < 0.02) return world.knock()
  },
  meet(world, side, top, thing) {
    if (world.level === 5) return climbs(world)
    if (world.level > 1) {
      world.over(thing, [0, 0, 6, 9, 7][world.level], [0, 0, 6, 5, 9][world.level])
      return world.level === 2 && flips(world)
    }
    world.climbs = { thing, side, from: world.him.y, to: top, edge: edge(world, thing, top, side) }
    world.do('climb')
  },
  stories: {
    // The dog comes running, and is petted
    *2({ world, him, add, drop, pose, wait, moves, love, grow, sign, WOW }) {
      const dog = add({ x: world.wide + 10, side: -1, free: true, draw: (to, one, time) => stamp(to, dotsOf(one.sits ? DOG.sit[0] : pick(DOG.run, one.stride || 0), Math.round(one.x) - 6, world.row(one.y + (one.sits ? Math.abs(Math.sin(time * 11)) * (one.glad || 0) : 0)), one.side)) })
      pose('stand')
      yield* wait(0.5)
      yield* sign(WOW, 0.35)
      yield* moves(dog, { x: him.x + 15 }, 1.1)
      dog.sits = true
      yield* wait(0.35)
      let hearts = 0
      yield* wait(2.1, (t) => {
        // His hand goes up and down over its head
        pose('plant')
        world.story.since = Math.floor(t * 9) & 1 ? 0.2 : 0.5
        dog.glad = 1.6
        if (t > hearts * 0.3) love(dog.x - 6 + (hearts++ % 2) * 6, 12)
      })
      grow(true)
      world.dog = { x: dog.x, y: 0, vy: 0, side: -1, stride: 0 }
      drop(dog)
      pose('stand')
      // Once around him, and then it knows where it belongs
      yield* wait(1)
    },
    // Something lies on the ground. It is a cape, and it fits
    *3({ world, him, add, drop, pose, wait, comes, sign, grow, WOW }) {
      const cape = add({ rows: LYING, x: him.x + 62 })
      yield* wait(0.4)
      yield* comes(cape, 11)
      pose('stand')
      yield* sign(WOW, 0.4)
      pose('plant')
      yield* wait(0.55)
      // Up it goes, over his head and around his neck
      pose('cheer')
      yield* wait(0.5, (t) => {
        cape.free = true
        cape.x = him.x + 11 * (1 - t)
        cape.y = 20 * Math.sin(t * Math.PI * 0.72)
      })
      drop(cape)
      grow()
      pose('stand')
      yield* wait(0.9, (t) => (him.side = Math.floor(t * 4) % 2 ? -1 : 1))
      him.side = 1
    },
    // A skateboard, just lying there
    *4({ world, him, add, drop, pose, wait, walk, comes, leap, sign, grow, WOW }) {
      const board = add({ rows: BOARD, x: him.x + 64 })
      yield* wait(0.4)
      yield* comes(board, 19)
      pose('stand')
      yield* sign(WOW, 0.4)
      yield* leap(board, 0.6, 14, 3)
      drop(board)
      him.y = 0
      grow()
      // Not so easy at first
      yield* walk(1.5, 34)
      void world
    },
    // Both roll up to it, he on his board and the dog beside him, and hop in
    *5({ world, him, add, drop, pose, wait, walk, comes, moves, leap, leaves, sign, grow, WOW }) {
      const bike = add({ x: him.x + 84, side: 1, stride: 0, pup: false, runs: false, draw: (to, one, time) => motorcycle(world, time, to, one) })
      yield* walk(0.6, 34)
      yield* comes(bike, 34, 40)
      yield* sign(WOW, 0.4)
      // The dog first, of course
      const from = world.dog || { x: him.x - 28, y: 0 }
      const dog = add({ x: from.x, y: 0, side: 1, free: true, stride: 0, front: true, draw: (to, one) => stamp(to, dotsOf(pick(DOG.run, one.stride), Math.round(one.x) - 6, world.row(one.y), one.side)) })
      world.dog = { away: true, x: him.x, y: 0 }
      yield* moves(dog, { x: bike.x - 26 }, 0.55)
      yield* moves(dog, { x: bike.x - 13, y: 6 }, 0.45, 14)
      drop(dog)
      bike.pup = true
      yield* wait(0.3)
      // He gets off the board, and up he goes
      leaves(3, 4, { rows: BOARD })
      yield* leap(bike, 0.75, 20, 8)
      drop(bike)
      him.y = 0
      grow()
      pose('walk')
      // It starts
      yield* wait(0.7, () => world.random() < 0.3 && world.burst('smoke', him.x - 20, 4, 1, 20, 8, 0.6))
      yield* walk(1.3, 58)
    }
  },
  edge: (world) => (world.level === 5 ? climbs(world) : world.hop(18)),
  states: {
    // The motorcycle, wheel by wheel. The sidecar comes last
    drive(world, dt) {
      const { him, crawls } = world
      const over = crawl(world, dt, WHEELS, 36, 21)
      him.y = (crawls.front + crawls.back) / 2
      if (!over) return
      him.y = him.since > 20 ? him.y : 0
      world.do('walk')
    },
    // Once around, and he lands on his feet
    flip(world, dt) {
      const { him } = world
      him.turn -= him.spin * dt
      world._hop(dt)
      if (him.does !== 'flip') him.turn = him.spin = 0
    },
    climb(world) {
      const { him, climbs } = world
      const { thing, side, from, to } = climbs
      const t = him.since / (0.55 + (to - from) * 0.075)
      him.x = thing.x + climbs.edge - side * 4 + side * 9 * between(0, (t - 0.62) / 0.38, 1)
      him.y = from + (to - from) * between(0, (t - 0.22) / 0.55, 1)
      him.reach = t < 0.3 ? 0 : t < 0.7 ? 1 : 2
      if (t < 1) return
      him.y = to
      world.do('walk')
    }
  },
  sees: ({ level }) => [0, 0, 10, 10, 13, 20][level],
  glides: ({ level }) => (level === 3 ? 21 : 0),
  brakes: ({ level }) => level === 5,
  // The dog, and the cape. Without him, the dog takes the motorcycle
  along(world, dt) {
    const { him, level } = world
    // Far enough behind that the cape doesn't cover it
    if (level > 1 && level < 5 && !world.dog?.away) world.dog = runs(world, world.dog, dt, { behind: level === 2 ? 15 : 30, jump: 44, ahead: 15 })
    if (level > 2) blow(world, dt, 6, { wind: [0, 0, 0, 2.6, 4, 5][level] })
    if (level < 5) return
    if (drives(world)) world.dog = { x: him.x, y: him.y, side: him.side, stride: him.stride }
    else if (world.dog) {
      const { dog } = world
      const gap = him.x - him.side * 4 - dog.x
      Object.assign(dog, { x: dog.x + between(-46, gap * 2, 46) * dt, y: Math.max(world.floor(dog.x), dog.y - 70 * dt), side: Math.abs(gap) > 3 ? Math.sign(gap) : dog.side, stride: dog.stride + (Math.abs(gap) * dt) / 4 })
    }
    if (world.dog && world.random() < dt * (world.roll > 2 ? 7 : 2.5)) world.bits.push({ kind: 'smoke', x: world.dog.x - world.dog.side * 12, y: world.dog.y + 3, vx: -world.dog.side * 14, vy: 5, life: 0.6 })
  },

  draw(world, time, to) {
    const { him, dog, level } = world
    if (dog && level > 1 && level < 5 && !dog.away) stamp(to, dotsOf(dog.still ? DOG.sit[0] : pick(DOG.run, dog.air ? 0 : dog.stride * 1.6), Math.round(dog.x) - 6, world.row(dog.y), dog.side))
    if (level === 5) motorcycle(world, time, to)
    if (drives(world)) return
    const { head, rows } = poseOf(world, time)
    const all = rows.map((row) => [...row])
    const [hx, hy] = head
    ;(world.asleep || (him.does === 'sit' && him.since < 0.9) ? ASLEEP : HEAD).forEach((row, y) => [...row].forEach((dot, x) => dot !== '.' && (all[hy + y][hx + x] = dot)))
    const sprite = all.map((row) => row.join(''))
    const left = Math.round(him.x) - 8
    const lift = skates(world) ? 4 : 0
    const dots = level > 2 && !opens(world) ? cloth(world, 6, lift) : []
    if (opens(world)) stamp(to, dotsOf(OPEN, Math.round(him.x) - 9, world.row(him.y + 15)))
    if (him.does === 'held') {
      const top = world.row(world.hand?.y ?? him.y + 17)
      dots.push(...hung(dotsOf(sprite, left, top + sprite.length - 1, him.side), top, him.swing))
    } else if (['fly', 'flip'].includes(him.does) && him.spin) dots.push(...turned(sprite.slice(-16), (Math.round((him.turn * 2) / Math.PI) * Math.PI) / 2, [7.5, 7.5], Math.round(him.x), world.row(him.y) - 7, him.side))
    else dots.push(...dotsOf(sprite, left, world.row(him.y) - lift - (him.does === 'cheer' ? Math.round(Math.abs(Math.sin(him.since * 9)) * 4) : 0), him.side))
    if (skates(world)) {
      const flips = him.does === 'hop' && him.since > 0.12 && him.since < 0.62
      const board = !flips ? BOARD : [BOARD, ['..............', '.############.'], [...BOARD].reverse(), ['.############.', '..............']][Math.floor((him.since - 0.12) * 16) % 4]
      dots.push(...dotsOf(board, Math.round(him.x) - 7, world.row(him.y) + (flips ? 1 : 0)))
    }
    stamp(to, dots)
  }
}

// Seen from the side: he in front, and the sidecar behind. When it climbs, the two of them move like the cars of a train.
// parked: somewhere without him
function motorcycle(world, time, to, parked) {
  const { him } = world
  // Where it is, also before it has moved for the first time
  const dog = parked || world.dog || him
  const { side } = dog
  const on = !parked && drives(world)
  const x = Math.round(dog.x)
  const glad = him.does === 'cheer' && on ? Math.abs(Math.sin(him.since * 6)) : 0
  const shakes = Math.floor(time * 15) & 1 && him.does !== 'rest' && !(parked && !parked.runs) ? 1 : 0
  const { asleep } = world
  const wheel = tire(dog.stride * 1.3)
  const at = (rows, a, b) => moved(dotsOf(rows, 0, 0), a, b)
  // Between which two points a part of it is held, and how high these are
  const { front, back, beside } = on && him.does === 'drive' ? world.crawls : { front: dog.y + glad * 4, back: dog.y, beside: dog.y }
  const part = (dots, [a, high], [b, higher]) => {
    const middle = (a + b) / 2
    const base = world.row((high + higher) / 2)
    return onto(dots.map(([u, v, tone]) => [u - middle, v, tone]), Math.atan2(higher - high, b - a)).map(([u, v, tone]) => [Math.round(x + side * (u + middle)), base + v, tone])
  }
  if (on) stamp(to, cloth(world, 5))
  stamp(to, part([
    ...at(wheel.slice(2, 7).map((row) => row.slice(2, 7)), -14, 0),
    ...(parked && !parked.pup ? [] : at(PUP[Math.floor(time * (world.roll > 2 || glad ? 7 : 1)) & 1], -14, -8 + (asleep ? 1 : 0))),
    ...at(SIDECAR, -18, -2)
  ], [WHEELS.beside, beside], [WHEELS.back, back]))
  stamp(to, part([
    ...at(wheel, -5, 0),
    ...at(wheel, 11, 0),
    ...at(BIKE, -5, -4 - shakes),
    ...(on ? [...at(RIDER, -3, -8 - shakes), ...at(asleep ? ASLEEP : HEAD, 0, -15 - shakes)] : [])
  ], [WHEELS.back, back], [WHEELS.front, front]))
}
