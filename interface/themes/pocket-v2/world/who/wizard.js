import { between, dotsOf, hung, pick, round, set, stamp } from '../pen'
import { STAR } from '../things'
import { shade } from './shared'

/* The wizard. An apprentice at first, without a hat and with a small wand, and half of his spells make him the frog. In the
   end he is the white wizard, with the stars around him. */
// The apprentice
const BOY = ['.#.#.#..', '.######.', '#######.', '##::::..', '#::#:#..', '.:::::..', '..:::...']
const BOY_SHUT = ['.#.#.#..', '.######.', '#######.', '##::::..', '#:##:#..', '.:::::..', '..:::...']
const SHIRT = [
  ['..#####..', '.#######.', '.#######.', '.#######.', '#########', '..##.##..', '..##.##..'],
  ['..#####..', '.#######.', '.#######.', '.#######.', '#########', '...###...', '..##.#...']
]
// The wizard
const DARK = {
  hat: ['...##......', '..####.....', '..#:##.....', '.#:::#.....', '.##:###....', '.######....', '.#######...', '############'],
  face: ['.######.', '.#:#:#..', '.::::::#', '.::::::.', '.::::::.', '..::::..', '...::...'],
  shut: ['.######.', '.#::::..', '.:#:#::#', '.::::::.', '.::::::.', '..::::..', '...::...'],
  robe: [
    ['...######...', '..########..', '..########..', '.##########.', '.##########.', '.##########.', '.##########.', '############', '############', '###.####.###'],
    ['...######...', '..########..', '..########..', '.##########.', '.##########.', '.##########.', '.##########.', '############', '############', '.####.####..']
  ]
}
// The white wizard: everything the other way round, and taller
const WHITE = {
  hat: ['....##......', '...#:##.....', '...#::#.....', '..#::::#....', '..#::::#....', '..#:::::#...', '.#::::::#...', '.#:::::::#..', '############'],
  face: ['.######.', '.#:#:#..', '.oooooo#', '.oooooo.', '.oooooo.', '.oooooo.', '..oooo..', '..oooo..', '...oo...'],
  shut: ['.######.', '.#::::..', '.o#o#oo#', '.oooooo.', '.oooooo.', '.oooooo.', '..oooo..', '..oooo..', '...oo...'],
  robe: [
    ['....######....', '...#::::::#...', '..#::::::::#..', '..#::::::::#..', '..#::::::::#..', '.#:::::::::#..', '.#::::::::::#.', '.#::::::::::#.', '#::::::::::::#', '#:::x::::x:::#', '#::x::::::x::#', '.##.####.###..'],
    ['....######....', '...#::::::#...', '..#::::::::#..', '..#::::::::#..', '..#::::::::#..', '.#:::::::::#..', '.#::::::::::#.', '.#::::::::::#.', '.#:::::::::::#', '#::::x::::x::#', '.#::x::::::x:#', '..###.###.##..']
  ]
}
const SHOES = [['.##..##.', '.##..##.'], ['##....##', '##....##']]
const ORB = ['.:.', ':o:', '.:.']
const FROG = [['.....##..', '....#:##.', '.#######.', '########.', '#.####.##', '##....###'], ['.....##..', '..###:##.', '#######..', '.######..', '##...##..', '#.....#..']]
// Wings up, wings down
const OWL = [
  ['##.#.......#.##', '#x###.###.###x#', '#xx#########xx#', '.#x#:::#:::#x#.', '..##:#:#:#:##..', '...#:::#:::#...', '...##::o::##...', '...#:::::::#...', '...#:x:x:x:#...', '...#::x:x::#...', '....#:::::#....', '.....#####.....', '.....##.##.....'],
  ['...#.......#...', '...##.###.##...', '...#########...', '...#:::#:::#...', '...#:#:#:#:#...', '...#:::#:::#...', '..###::o::###..', '.#x#:::::::#x#.', '#xx#:x:x:x:#xx#', '#xx#::x:x::#xx#', '#x#.#:::::#.#x#', '##...#####...##', '.....##.##.....']
]
const SITS = ['.#.......#.', '.##.###.##.', '.#########.', '.#:::#:::#.', '.#:#:#:#:#.', '.#:::#:::#.', '.###::o::##', '#x#:::::#x#', '#x#:x:x:#x#', '#xx#:x:#xx#', '.#x#:::#x#.', '..##.#.##..', '....#.#....']
const FLOWER = ['..oo..', '.o::o.', '.o::o.', '..oo..', '..#...', '.##.#.', '..###.', '..#...']
const BIRD = [['#.....#', '.##.##.', '..###..'], ['.......', '.#####.', '#..#..#']]
const CHICKEN = [['......##.', '#....##:o', '##..####.', '#######..', '.#####...', '..###....', '..o.o....', '.oo.oo...'], ['......##.', '#....##:o', '##..####.', '#######..', '.#####...', '..###....', '..o..o...', '..oo.....']]
const SMALLEST = ['#####', '#:o:#', '#o:o#', '#:o:#', '#####']
const DOOR = ['....########....', '..##oooooooo##..', '.#oo########oo#.', '.#o#........#o#.', '#o#..........#o#', '#o#..........#o#', '#o#..........#o#', '#o#..........#o#', '#o#..........#o#', '#o#..........#o#', '#o#..........#o#', '#o#..........#o#', '#o#..........#o#', '#o#..........#o#', '#o#..........#o#', '#o#..........#o#', '#o#..........#o#', '#o#..........#o#', '#o#..........#o#', '#o#..........#o#', '#o#..........#o#', '#o#..........#o#', '#o#..........#o#', '#o#..........#o#', '#o#..........#o#', '#o#..........#o#', '###..........###']
const BALLOON = ['...####...', '..#oooo#..', '.#o::ooo#.', '#oo:ooooo#', '#oooooooo#', '#oooooooo#', '.#oooooo#.', '..#oooo#..', '...####...', '....##....', '....#.....', '.....#....', '....#.....', '....#.....', '.....#....']
const ROCKET = ['...#...', '..#o#..', '.#ooo#.', '.#xxx#.', '.#ooo#.', '.#xxx#.', '.#ooo#.', '#######', '...#...', '...#...', '...#...']
// What he has up his sleeve. Never the same twice in a row
const TRICKS = [[], ['flower'], ['flower', 'chicken', 'frog', 'smallest'], ['chicken', 'smallest', 'bubbles', 'door', 'flock'], ['balloon', 'bubbles', 'flock', 'balloon', 'chicken'], ['light', 'rocket', 'bubbles', 'rocket', 'shooting star']]
const WIDTH = { door: 16, smallest: 5, chicken: 9, flock: 19, rocket: 7 }
const CARPET = 'xoxxoxxoxxoxxoxxoxxox'
const TALL = [0, 15, 25, 25, 25, 30]

// Lying on the ground, or on its way somewhere
const carpets = (world) => (to, { x, y, long = 21, waves = 0 }, time) =>
  stamp(to, [...CARPET].slice(0, Math.round(long)).flatMap((dot, n) => {
    const [a, b] = [Math.round(x) - n, world.row(y) - Math.round(Math.sin(time * 6 + n * 0.6) * waves)]
    return [[a, b, 1], [a, b - 1, dot === 'x' ? 2 : 3], [a, b - 2, dot === 'x' ? 3 : 4], [a, b - 3, 1]]
  }))
const cast = (world, thing) => {
  world.spell = { thing, fails: world.level === 1 && world.random() < 0.45 }
  world.do('spell')
}
const STATES = {
  spell(world) {
    const { him, spell, level } = world
    const { thing } = spell
    him.x = Math.max(4, him.x)
    const quick = level > 1 ? 0.55 : 0.85
    if (world.random() < 0.3) world.bits.push({ kind: 'spark', x: him.x + him.side * 9 + (world.random() - 0.5) * 8, y: him.y + (level === 1 ? 12 : 22) + world.random() * 5, vx: 0, vy: 5, life: 0.4 })
    if (him.since > quick && !spell.done) {
      spell.done = true
      if (spell.fails) {
        world.burst('smoke', him.x, him.y + 7, 12, 40, 14, 0.9)
        return world.do('frog')
      }
      const [x, y] = [thing.x + thing.wide / 2, thing.high / 2]
      const all = TRICKS[level].filter((one) => one !== world.trick || TRICKS[level].length < 2)
      const trick = thing.rolls && level < 4 ? 'bird' : all[Math.floor(world.random() * all.length)]
      world.trick = trick
      if (trick === 'light') {
        world.gone(thing)
        world.burst('star', x, y, 22, 110, 60, 1.4)
      } else if (trick === 'shooting star') {
        world.gone(thing)
        for (let n = 0; n < 16; n++) world.bits.push({ kind: n ? 'spark' : 'star', x: x - n * 1.6, y: y - n * 1.2, vx: 74, vy: 62, life: 1.5 - n * 0.05 })
      } else if (trick === 'bubbles') {
        world.gone(thing)
        for (let n = 0; n < 12; n++) world.bits.push({ kind: 'bubble', x: x + (world.random() - 0.5) * thing.wide, y: world.random() * thing.high, vx: (world.random() - 0.5) * 14, vy: 9 + world.random() * 17, life: 1.3 + world.random() * 1.5, size: 1.5 + world.random() * 2.2 })
      } else if (trick === 'balloon') Object.assign(thing, { through: true, rolls: 0, lifts: 2, balloon: true })
      else {
        world.burst('smoke', x, y, 10, 34, 12, 0.8)
        world.burst('spark', x, y, 7, 50, 20, 0.7)
        const wide = WIDTH[trick] || 8
        Object.assign(thing, { becomes: trick, through: true, rolls: 0, x: x - wide / 2, wide, lifts: { bird: 9, flock: 7, rocket: 3 }[trick] || 0, flees: trick === 'chicken' ? 34 : 0 })
      }
    }
    if (him.since > quick + 0.4) world.do('walk')
  },
  // It went wrong. He has to jump over it himself
  frog(world, dt) {
    const { him } = world
    if (him.since < dt * 1.5) Object.assign(him, { leaps: 0, vy: 0 })
    him.vy -= world.FALL * dt
    const floor = world.floor(him.x)
    him.y += him.vy * dt
    if (him.y <= floor) {
      him.y = floor
      him.vy = 0
      him.x = Math.max(4, him.x - world.roll * dt)
      if (him.since - him.leaps > 0.35) {
        him.leaps = him.since
        him.vy = world.jump(Math.max(9, world.floor(him.x + 7) - him.y + 5))
      }
    } else if (world.floor(him.x + 5) - him.y < 3) him.x += 19 * dt
    const over = !world.things.some((thing) => !thing.through && thing.x + thing.wide > him.x - 5 && thing.x < him.x + 14)
    if ((him.since > 2 && over && him.y < 1) || him.since > 12) {
      him.vy = 0
      world.burst('smoke', him.x, him.y + 7, 12, 40, 14, 0.9)
      world.do('walk')
    }
  }
}

export default {
  id: 7,
  name: 'Wizard',
  levels: ['An apprentice. When a spell goes wrong, he is the frog', 'Hat, beard and staff. Now they work', 'An owl keeps an eye on everything', 'A flying carpet. Boxes float away', 'With the stars around him. Everything turns into light'],
  home: 6,
  icon: ['...##.......', '..###.......', '..####......', '.######...#.', '###########.', '...#.#....#.', '..........#.', '..##....###.', '.####..####.', '.##########.', '.########.#.', '#########.#.', '#########.#.', '#########.#.'],
  // With dignity, except for the apprentice. The carpet is quick
  pace: ({ level }) => [[], [4, 21], [6, 17], [6, 17], [3, 28], [5, 18]][level],
  high: (level) => TALL[level],
  head: (level) => [0, 13, 21, 21, 21, 24][level],
  tall: (level) => [0, 15, 26, 26, 39, 34][level],
  brakes: ({ level }) => level > 3,
  sees: ({ level }) => (level > 3 ? 36 : 17),
  barrel: (world, barrel, until) => until < 0.95 && cast(world, barrel),
  meet: (world, side, top, thing) => cast(world, thing),
  states: STATES,
  stories: {
    // The things of an old master, and nobody there
    *2({ world, him, add, drop, pose, wait, comes, sign, flicker, puff, grow, WOW }) {
      const staff = add({ x: him.x + 66, y: 0, draw: (to, one) => stamp(to, [...Array.from({ length: 18 }, (_, n) => [Math.round(one.x) + 6, world.row(one.y + n), 1]), ...dotsOf(ORB, Math.round(one.x) + 5, world.row(one.y + 18))]) })
      const hat = add({ rows: DARK.hat, x: him.x + 64, front: true })
      yield* wait(0.4)
      yield* comes(hat, 15)
      yield* sign(WOW, 0.4)
      pose('plant')
      yield* wait(0.4)
      hat.free = true
      const from = hat.x
      yield* wait(0.6, (t) => {
        hat.x = from + (him.x - from) * t
        hat.y = 11 * t + Math.sin(t * Math.PI) * 11
      })
      // Over his eyes. It doesn't fit yet
      yield* wait(0.5, (t) => (hat.y = 11 - 4 * t))
      world.burst('spark', him.x, 10, 14, 70, 40, 0.7)
      yield* flicker(1.3)
      drop(hat)
      drop(staff)
      grow()
      puff()
      pose('cheer')
      yield* wait(0.6)
    },
    // The owl flies in, has a good look at him from all sides, and stays
    *3({ world, him, add, drop, pose, wait, moves, love, grow }) {
      const owl = add({ x: world.wide + 14, y: world.high - 6, side: -1, free: true, front: true, draw: (to, one, time) => stamp(to, dotsOf(OWL[Math.floor(time * 7) & 1], Math.round(one.x) - 7, world.row(one.y), one.side)) })
      pose('stand')
      yield* wait(0.3)
      yield* moves(owl, { x: him.x + 24, y: 14 }, 0.9)
      yield* wait(2.9, (t) => {
        const way = t * Math.PI * 5
        owl.x = him.x + Math.cos(way) * 24
        owl.y = 14 + Math.sin(way) * 7 + t * 5
        owl.front = Math.sin(way) < 0
        owl.side = Math.sin(way) > 0 ? -1 : 1
        him.side = owl.x > him.x ? 1 : -1
      })
      him.side = 1
      love(him.x - 2, 28)
      grow(true)
      world.friends = [{ x: owl.x, y: owl.y }]
      drop(owl)
      yield* wait(0.9)
    },
    // A carpet rolls along and spreads itself out under his feet
    *4({ world, him, add, drop, pose, wait, moves, sign, grow, WOW }) {
      const roll = add({ x: world.wide + 10, y: 0, free: true, front: true, stride: 0, draw: (to, one) => stamp(to, dotsOf(round(3.5, -one.stride * 1.2, (a, b, far) => (far > 3.6 ? '' : far > 2.5 ? '#' : far > 1.4 ? 'o' : a > 0 ? '#' : 'x')), Math.round(one.x) - 3, world.row(one.y))) })
      const rug = add({ x: 0, y: 0, free: true, long: 0, draw: carpets(world) })
      pose('stand')
      yield* wait(0.3)
      yield* moves(roll, { x: him.x + 12 }, 1.2)
      yield* sign(WOW, 0.4)
      // Under his feet and out on the other side
      rug.x = him.x + 11
      yield* wait(0.8, (t, dt) => {
        roll.stride += dt * 9
        roll.x = him.x + 12 - 22 * t
        rug.long = 22 * t
      })
      drop(roll)
      yield* wait(0.3)
      him.y = -10
      drop(rug)
      grow(true)
      world.dust(him.x, 0, 8, 24)
      pose('walk')
      yield* wait(1.2, (t) => (him.y = -10 * (1 - t) ** 2))
    },
    // He calls the stars, and they lift him off his carpet
    *5({ world, him, story, add, drop, pose, wait, leaves, flicker, grow, puff }) {
      pose('cheer')
      // The owl goes out of the way. It will be back
      const [owl] = world.friends || [{ x: him.x - 19, y: 30 }]
      add({ x: owl.x, y: owl.y, side: -1, free: true, vx: -34, vy: 13, draw: (to, one, time) => stamp(to, dotsOf(OWL[Math.floor(time * 7) & 1], Math.round(one.x) - 7, world.row(one.y), one.side)) })
      world.friends = null
      story.still = true
      const stars = Array.from({ length: 7 }, (_, n) => add({ rows: STAR, line: 1, x: him.x + (n - 3) * 17, y: world.high + 6 + (n % 3) * 9, free: true, n }))
      stars.forEach((one) => (one.from = { x: one.x, y: one.y }))
      const ring = (one, turn, wide) => {
        const way = (one.n * Math.PI * 2) / 7 + turn
        one.front = Math.sin(way) < 0
        return { x: him.x + Math.cos(way) * wide, y: him.y + 16 + Math.sin(way) * 7 }
      }
      him.y = 0
      yield* wait(1.4, (t) => {
        story.since = 0.05
        stars.forEach((one) => {
          const to = ring(one, 0, 20)
          one.x = one.from.x + (to.x - one.from.x) * t
          one.y = one.from.y + (to.y + 9 - one.from.y) * t * t
        })
      })
      const rug = leaves(3, 13, { x: him.x + 10, y: 9, free: true, waves: 1.2, draw: carpets(world) })
      // Around him, faster and faster, and the carpet flies off without him
      yield* wait(1.9, (t) => {
        story.since = 0.05
        rug.x = him.x + 10 - t * t * 130
        rug.y = 9 + t * t * 12
        him.y = 13 - 9 * t
        stars.forEach((one) => Object.assign(one, ring(one, t * t * 14, 20 - t * 6)))
      })
      yield* flicker(1.1)
      stars.forEach(drop)
      story.still = false
      him.y = 0
      grow(true)
      puff()
      pose('cheer')
      yield* wait(0.7)
    }
  },
  along(world, dt) {
    const { him, level } = world
    world.circle = (world.circle || 0) + dt * 1.5
    // Fireworks
    world.things.forEach((thing) => {
      if (thing.becomes !== 'rocket') return
      thing.lifts += dt * 60
      if (world.random() < dt * 40) world.bits.push({ kind: 'fire', x: thing.x + 3, y: thing.y - 1, vx: 0, vy: -20, life: 0.35 })
      if (thing.y < world.high * 0.6) return
      world.gone(thing)
      for (let n = 0; n < 34; n++) {
        const [way, far] = [(n * Math.PI * 2) / 17, n < 17 ? 46 : 27]
        world.bits.push({ kind: n % 3 ? 'spark' : 'star', x: thing.x + 3, y: thing.y + 6, vx: Math.cos(way) * far, vy: Math.sin(way) * far + 14, life: 0.9 + world.random() * 0.7, falls: n % 3 === 0 })
      }
    })
    if (level < 3) return
    if (level === 5) {
      if (world.random() < dt * 6) world.bits.push({ kind: 'spark', x: him.x - him.side * 7, y: him.y + 4 + world.random() * 16, vx: -him.side * 6, vy: 3, life: 0.7 })
      return visit(world, dt)
    }
    const owl = (world.friends = world.friends || [{ x: him.x - 16, y: 22 }])[0]
    owl.x += (him.x - him.side * 19 - owl.x) * Math.min(1, dt * 2)
    owl.y += (him.y + 17 + (level === 4 ? 4 : 0) + Math.sin(world.circle * 2) * 3 - owl.y) * Math.min(1, dt * 3)
  },

  draw(world, time, to) {
    const { him, level } = world
    const { does, side } = him
    if (level === 5 && world.friends?.[0].there) {
      const [owl] = world.friends
      stamp(to, dotsOf(owl.sits ? SITS : OWL[Math.floor(time * 7) & 1], Math.round(owl.x) - (owl.sits ? 5 : 7), world.row(owl.y), owl.side))
    }
    if (world.friends && level < 5) stamp(to, dotsOf(OWL[Math.floor(time * 5) & 1], Math.round(world.friends[0].x) - 7, world.row(world.friends[0].y)))
    if (does === 'frog') return stamp(to, dotsOf(him.vy ? FROG[1] : FROG[0], Math.round(him.x) - 4, world.row(him.y), side))
    if (level === 1) return apprentice(world, time, to)
    if (level < 5) return grown(world, time, to, DARK)
    // The ring of stars, half of it behind him
    const seen = !['held', 'fly', 'sit', 'rise'].includes(does)
    const ring = Array.from({ length: 7 }, (_, n) => (world.circle || 0) + (n * Math.PI * 2) / 7)
    const star = (turn) => stamp(to, dotsOf(STAR, Math.round(him.x + Math.cos(turn) * 19) - 1, world.row(him.y + 16 + Math.sin(turn) * 7) + 1), 1)
    if (seen) ring.filter((turn) => Math.sin(turn) > 0).forEach(star)
    grown(world, time, to, WHITE)
    if (seen) ring.filter((turn) => Math.sin(turn) <= 0).forEach(star)
  },
  // What came of it
  thing(to, thing, x, y, time) {
    if (thing.balloon) stamp(to, dotsOf(BALLOON, x + Math.round(thing.wide / 2) - 5, y - thing.high))
    if (!thing.becomes) return
    if (thing.becomes === 'flock') return [0, 1, 2].forEach((n) => stamp(to, dotsOf(pick(BIRD, time * 8 + n), x + n * 6, y - [3, 8, 2][n] - Math.round(Math.sin(time * 5 + n * 2)))))
    const rows = { flower: FLOWER, bird: pick(BIRD, time * 7), frog: FROG[time % 1.2 < 0.35 ? 1 : 0], chicken: pick(CHICKEN, time * 12), smallest: SMALLEST, door: DOOR, rocket: ROCKET }[thing.becomes]
    stamp(to, dotsOf(rows, x, y - (thing.becomes === 'frog' && time % 1.2 < 0.35 ? 4 : 0)))
    if (thing.becomes === 'door' && time % 0.5 < 0.25) stamp(to, dotsOf(STAR, x + 3 + (Math.floor(time * 2) % 4) * 3, y - 28), 0)
    if (thing.becomes === 'flower' && time % 1 < 0.2) stamp(to, dotsOf(STAR, x + 5, y - 8), 0)
  }
}

// The owl has things of its own to do. It swoops in, sits on his staff for a while, and is off again
function visit(world, dt) {
  const { him } = world
  if (!world.friends) world.friends = [{ x: -20, y: world.high, wait: 4 + world.random() * 5, there: false }]
  const [owl] = world.friends
  const perch = { x: him.x + him.side * 9, y: him.y + 30 }
  if (!owl.there) {
    owl.wait -= dt
    if (owl.wait > 0 || him.does !== 'walk') return
    Object.assign(owl, { there: true, sits: false, leaves: false, side: world.random() < 0.6 ? 1 : -1, time: 0 })
    owl.x = owl.side > 0 ? -12 : world.wide + 12
    owl.y = world.high - 4
  }
  owl.time += dt
  if (owl.leaves) {
    owl.x += owl.side * 62 * dt
    owl.y += (8 + owl.time * 26) * dt
    if (owl.x < -16 || owl.x > world.wide + 16 || owl.y > world.high + 18) Object.assign(owl, { there: false, wait: 9 + world.random() * 14 })
    return
  }
  if (owl.sits) {
    // Not when he is taken away, and not for ever
    if (owl.time > 6 || him.does !== 'walk') Object.assign(owl, { sits: false, leaves: true, time: 0 })
    else Object.assign(owl, { x: perch.x, y: perch.y, side: him.side })
    return
  }
  // Down in a bow, and up to the staff
  const gap = perch.x - owl.x
  owl.x += Math.sign(gap) * Math.min(Math.abs(gap), 54 * dt)
  const low = Math.abs(gap) > 26 ? Math.max(9, perch.y - 20) : perch.y
  owl.y += (low - owl.y) * Math.min(1, dt * 3.4)
  owl.side = Math.sign(gap) || owl.side
  if (Math.abs(gap) < 1.5 && Math.abs(perch.y - owl.y) < 3) Object.assign(owl, { sits: true, time: 0 })
  if (owl.time > 9) Object.assign(owl, { leaves: true, time: 0 })
}

// A burst of light at the end of what he casts with
function light(to, a, b, time) {
  for (let k = 0; k < 8; k++) for (let r = 3; r < 4 + ((time * 14) % 5); r += 2) set(to, Math.round(a + Math.cos((k * Math.PI) / 4) * r), Math.round(b + Math.sin((k * Math.PI) / 4) * r), 4)
}

function apprentice(world, time, to) {
  const { him } = world
  const { does, side } = him
  const x = Math.round(him.x)
  const down = ['sit', 'rest'].includes(does)
  const raised = does === 'spell' || does === 'cheer'
  const base = world.row(him.y) - (does === 'cheer' ? Math.round(Math.abs(Math.sin(him.since * 10)) * 5) : 0)
  const step = does === 'held' ? Math.floor(time * 8) & 1 : him.pace > 1.5 && does === 'walk' ? Math.floor(him.stride * 2.2) & 1 : 0
  const put = (rows, left, y) => dotsOf(rows, x + (side > 0 ? left : -left - rows[0].length + 1), y, side)
  const shirt = down ? [...SHIRT[0].slice(0, 5), '...######'] : SHIRT[step]
  const head = world.asleep || (does === 'sit' && him.since < 0.9) ? BOY_SHUT : BOY
  const neck = base - shirt.length + 1
  const line = (many, at) => Array.from({ length: many }, (_, n) => [...at(n), 1])
  const arm = raised ? line(7, (n) => [x + side * (4 + Math.floor(n * 0.6)), neck + 1 - n]) : [...line(4, (n) => [x + side * (4 + n), neck + 3]), ...line(4, (n) => [x + side * 8, neck + 2 - n])]
  const dots = [...put(shirt, -4, base), ...arm, ...put(head, -3, neck)]
  if (does === 'held') {
    const top = world.row(world.hand?.y ?? him.y + TALL[1])
    return stamp(to, hung(dots.map(([a, b, tone]) => [a, b - base + top + TALL[1] - 1, tone]), top, him.swing))
  }
  // A star at the end of the wand
  stamp(to, [...dots, ...dotsOf(ORB, x + side * 8 - 1, neck - (raised ? 5 : 2))])
  if (raised) light(to, x + side * 8, neck - 7, time)
}

function grown(world, time, to, looks) {
  const { him, level } = world
  const { does, side } = him
  const x = Math.round(him.x)
  const white = level === 5
  const carpet = level === 4 && ['walk', 'spell', 'plant', 'cheer', 'hop'].includes(does)
  const down = ['sit', 'rest'].includes(does)
  // Well above the ground
  const above = carpet ? 9 + Math.round(Math.sin(time * 2.2) * 2) : 0
  const lift = carpet ? above + 4 : white && !down && does !== 'fly' ? 4 + Math.round(Math.sin(time * 2.4) * 1.5) : 0
  const hop = does === 'cheer' ? Math.round(Math.abs(Math.sin(him.since * 9)) * 4) : 0
  const base = world.row(him.y) - lift - hop
  const face = world.asleep || (does === 'sit' && him.since < 0.9) ? looks.shut : looks.face
  const put = (rows, left, y) => dotsOf(rows, x + (side > 0 ? left : -left - rows[0].length + 1), y, side)
  const half = looks.robe[0][0].length / 2
  const high = looks.robe[0].length
  const staff = (far, up, long = white ? 21 : 18) => [...Array.from({ length: long }, (_, n) => [x + side * far, base - up - n, 1]), ...dotsOf(ORB, x + side * far - 1, base - up - long)]

  if (does === 'held') {
    // By the tip of his hat, and it gets longer
    const top = world.row(world.hand?.y ?? him.y + TALL[level])
    const long = 2 + Math.round(Math.min(4, Math.abs(him.sway)))
    const tip = Array.from({ length: long }, (_, y) => [[x - side, top + y, 1], [x - side * 2, top + y, 1]]).flat()
    const under = top + long + looks.hat.length
    return stamp(to, hung([...tip, ...put(SHOES[Math.floor(time * 8) & 1], -4, under + high + 4), ...put(looks.robe[Math.floor(time * 8) & 1], -half, under + high + 2), ...put(face, -3, under + face.length - 1), ...put(looks.hat, -5, under - 1)], top, him.swing))
  }
  if (does === 'fly') {
    // The hat takes its time
    const lag = Math.round(between(0, -him.vy / 14, 7))
    const chin = base - high + face.length - 4
    stamp(to, [...put(SHOES[1], -4, base + 1), ...put(looks.robe[0], -half, base - 1), ...put(face, -3, chin)])
    stamp(to, put(looks.hat, -5, chin - face.length + 1 - lag))
    return stamp(to, staff(half + 3, 4))
  }
  if (white && lift) shade(to, world, him.x, 6)
  if (carpet) {
    const y = world.row(him.y) - hop - above
    shade(to, world, him.x, 9)
    stamp(to, [...CARPET].flatMap((dot, n) => {
      const h = y - 2 + Math.round(Math.sin(time * 6 + n * 0.6) * 1.2)
      return [[x - 10 + n, h - 1, 1], [x - 10 + n, h, dot === 'x' ? 2 : 3], [x - 10 + n, h + 1, dot === 'x' ? 3 : 4], [x - 10 + n, h + 2, 1]]
    }))
  }
  const robe = down ? looks.robe[0].slice(3) : looks.robe[him.pace > 1.5 || does === 'cheer' ? Math.floor(him.stride * 1.2 + time * 2) & 1 : 0]
  const low = down ? 3 : 0
  // The hat is thrown off when he lands, and comes down again
  const thrown = does === 'sit' && him.since < 0.7 ? Math.round(Math.sin((him.since / 0.7) * Math.PI) * 11) : 0
  const nods = does === 'rest' ? 1 : 0
  const raised = does === 'spell' || does === 'cheer'
  const chin = base - high + face.length - 3 + low + nods
  const far = half + (raised ? 3 : 2)
  stamp(to, [...staff(far, raised ? 5 : 0, down ? 14 : undefined), ...put(robe, -half, base), ...put(['###'], half - 1 + (raised ? 1 : 0), base - high + 5 + low - (raised ? 3 : 0)), ...put(face, -3, chin), ...put(looks.hat, -5, chin - face.length + 1 - thrown)])
  if (down) stamp(to, put(['####'], half, base))
  if (raised) light(to, x + side * far, base - (white ? 28 : 25), time)
}
