import { band, between, dotsOf, pick, round, set, stamp, turned } from '../pen'
import { crushes, shade } from './shared'

/* The robot. Small and on tracks at first, and rebuilt at every level, up to a giant. Stretches over things on a pole, later
   lifts them, flies over them, burns them. Falls to pieces when you throw it, and always finds all of them again. */
const SMALL = ['.....oo.....', '.....##.....', '..########..', '..#::::::#..', '..#:::##:#..', '..#:::##:#..', '..#::::::#..', '..########..', '....####....']
const HEAD = ['#########', '#:::::::#', '#::#::#:#', '#::#::#:#', '#:::::::#', '#########']
const OFF = ['#########', '#:::::::#', '#:::::::#', '#:##:##:#', '#:::::::#', '#########']
const GLAD = ['#########', '#:::::::#', '#:#:#:#:#', '#::#:::##', '#:::::::#', '#########']
const DIZZY = ['#########', '#:::::::#', '#:#:#:#:#', '#::#:::##', '#:#:#:#:#', '#########']
const TORSO = ['#######', '##ooo##', '##oxo##', '.#####.']
const ARM = ['##', '##', '.#', '##', '#.']
const ARM_UP = ['#.', '##', '.#', '##', '##']
const DRONE = [['##########', '....##....', '..######..', '.#::##::#.', '.#::##::#.', '..######..', '..#....#..'], ['...####...', '....##....', '..######..', '.#::##::#.', '.#::##::#.', '..######..', '..#....#..']]
// The crane that comes with level 3
const CRANE = ['.....##########..', '....##......####.', '...##..........#.', '..##...........#.', '..##.........#.#.', '..##.........###.', '..##..........#..', '..##.............', '..##.............', '..##.............', '.####............']
const JET = ['#........', '###......', '#oo##....', '#ooooo##.', '.#oooooo#', '..##ooo##', '....####.', '...#xx#..', '...####..']
const MECH = [
  '....##..................##....',
  '....##...############...##....',
  '...####..#::::::::::#..####...',
  '..#oooo###::::::::::###oooo#..',
  '..#oooo###::::::::::###oooo#..',
  '..#oooo###::::::::::###oooo#..',
  '..########::::::::::########..',
  '..####.################.####..',
  '.#oo#..#oooooooooooooo#..#oo#.',
  '.#oo#..#oo##########oo#..#oo#.',
  '.#oo#..#oo#:x:x:x:x#oo#..#oo#.',
  '.#oo#..#oo##########oo#..#oo#.',
  '.####..#oooooooooooooo#..####.',
  '#.##.#..##############..#.##.#',
  '#....#....##########....#....#'
]
const LEG = ['#####.', '#ooo#.', '#ooo#.', '.#oo#.', '.#oo#.', '#####.', '#oooo#', '######']
// One light spot shows that it turns
const wheel = (turn, r = 3.5) => round(r, turn, (a, b, far) => (far > r + 0.1 ? '' : far < 0.8 ? ':' : Math.hypot(a - 1.8, b) < 0.8 ? ':' : '#'))
// Tracks that run
function tracks(wide, turn) {
  const run = Math.floor(turn * 3)
  const edge = (y) => Array.from({ length: wide }, (_, x) => (x === 0 || x === wide - 1 ? '.' : (x + (y ? -run : run)) % 3 === 0 ? 'o' : '#')).join('')
  const inside = Array.from({ length: wide }, (_, x) => (x < 1 || x > wide - 2 ? '#' : (x - 1) % 4 === 1 ? ':' : '#')).join('')
  return [edge(0), inside, edge(1)]
}
const TALL = [0, 13, 20, 20, 24, 27]

const spring = (world, top) => {
  world.lifts = { top, off: false }
  world.him.tall = 0
  world.do('spring')
}
const STATES = {
  // Down on its spring, and up it shoots. The wheel comes after
  spring(world, dt) {
    const { him, lifts } = world
    if (lifts.down) {
      // The landing is soft
      him.x = Math.max(4, him.x - world.roll * dt)
      him.tall = -4 * Math.sin(Math.min(1, (him.since - lifts.down) / 0.24) * Math.PI)
      if (him.since - lifts.down < 0.24) return
      him.tall = 0
      return world.do('walk')
    }
    if (him.since < 0.26) {
      him.x = Math.max(4, him.x - world.roll * dt)
      him.tall = -5 * Math.sin((him.since / 0.26) * Math.PI * 0.5)
      return
    }
    if (!lifts.off) {
      lifts.off = true
      him.vy = world.jump(lifts.top - him.y + 5)
    }
    him.vy -= world.FALL * dt
    const x = him.x + him.side * (him.vy > 20 ? 5 : 15) * dt
    if (world.floor(x + him.side * 3) - him.y < 3) him.x = x
    him.y += him.vy * dt
    // The body first, then it pulls the rest up
    him.tall += ((him.vy > 0 ? 9 : 2) - him.tall) * Math.min(1, dt * 11)
    const floor = world.floor(him.x)
    if (him.vy > 0 || him.y > floor) return
    him.y = floor
    him.vy = 0
    lifts.down = him.since
    world.dust(him.x, floor, 4, 12)
  },
  // The crane takes it up, over the head, and puts it down behind
  carry(world) {
    const { him, lifts } = world
    const { thing } = lifts
    const t = Math.min(1, him.since / 1.5)
    him.x = Math.max(4, him.x)
    thing.through = true
    const way = Math.PI * t
    thing.x = him.x - thing.wide / 2 + Math.cos(way) * (thing.wide / 2 + 11)
    thing.y = Math.sin(way) * 27
    if (t < 1) return
    thing.y = 0
    world.dust(thing.x + thing.wide / 2, 0, 5)
    world.do('walk')
  },
  // Gently over it
  hover(world, dt) {
    const { him, lifts } = world
    // From when it sees it until it has passed
    const busy = world.things.some((thing) => (thing.rolls || !thing.through) && thing.x < him.x + 40 && thing.x + thing.wide > him.x - 14)
    if (busy || him.since < 0.7) him.y += (lifts.top + 2 - him.y) * Math.min(1, dt * 2.2)
    else him.y = Math.max(0, him.y - Math.max(5, him.y * 1.6) * dt)
    him.x += between(-3, (world.target - him.x) * 1.5, 9) * dt
    if (!busy && him.y <= 0) world.do('walk')
  },
  // A giant from an old film: up goes the foot, over the thing, and down. Then it walks on as if nothing had been there
  stomp(world, dt) {
    const { him, lifts } = world
    const { thing } = lifts
    if (!lifts.down) {
      lifts.up = Math.sin(Math.min(1, him.since / 0.5) * Math.PI * 0.5)
      // Into the step, until it is right below
      world.go(him.since > 0.4 ? world.roll + 9 : 0, dt)
      if (thing.x + thing.wide / 2 - him.x > 12 && him.since < 4) return
      if (him.since < 0.55) return
      lifts.down = him.since
      world.shake = 0.5
      world.smash(thing)
      world.dust(him.x + 11, 0, 18, 50)
      world.burst('smoke', him.x + 11, 3, 8, 60, 12, 0.9)
      return
    }
    lifts.up = Math.max(0, 1 - (him.since - lifts.down) / 0.06)
    world.go(0, dt)
    if (him.since - lifts.down > 0.55) world.do('walk')
  },
  // Two beams, and it is gone
  laser(world) {
    const { him, lifts } = world
    him.x = Math.max(4, him.x)
    lifts.beam = him.since > 0.25 && him.since < 0.8
    if (lifts.beam && world.random() < 0.6) world.burst('fire', lifts.thing.x + 2, 8, 1, 20, 14, 0.4)
    if (him.since > 0.8 && !lifts.done) {
      lifts.done = true
      world.smash(lifts.thing)
    }
    if (him.since > 1.05) world.do('walk')
  },
  // Every piece on its own
  sit(world, dt) {
    const { him } = world
    world.rides(dt)
    if (him.does !== 'sit') return
    if (!him.parts) him.parts = pieces(world)
    him.parts.forEach((part) => {
      part.x += part.vx * dt - world.roll * dt
      part.vy -= world.FALL * dt
      part.y += part.vy * dt
      part.turn += part.spin * dt
      if (part.y > 0) return
      part.y = 0
      part.vy = Math.abs(part.vy) > 30 ? -part.vy * 0.42 : 0
      part.vx *= 0.72
      part.spin *= 0.6
    })
    if (him.since > 1.8) world.do('rise')
  },
  rise(world, dt) {
    const { him } = world
    world.rides(dt)
    if (him.since < 0.65) return
    him.parts = null
    world.do('walk')
  }
}

// Which pieces there are, and where each one belongs: [name, x, y]
const PARTS = [
  null,
  [['small', 0, 3], ['tracks', 0, 0]],
  [['head', 0, 11], ['torso', 0, 7], ['wheel', 0, 0], ['arm', -5, 8], ['arm', 5, 8]],
  [['head', 0, 11], ['torso', 0, 7], ['wheel', 0, 0], ['arm', 5, 8], ['crane', -1, 9]],
  [['head', 0, 16], ['torso', 0, 12], ['jet', -9, 9], ['jet', 9, 9]],
  [['mech', 0, 7], ['head', 0, 15], ['leg', -5, 0], ['leg', 5, 0]]
]
function pieces(world) {
  const { him, random } = world
  return PARTS[world.level].map(([name, x, y]) => ({ name, x: him.x + x, y: him.y + y, home: [x, y], vx: x * 7 + (random() - 0.5) * 60, vy: 40 + random() * 70, turn: 0, spin: (random() - 0.5) * (name === 'mech' ? 4 : 20) }))
}
const PICTURE = { small: () => SMALL, tracks: ({ turn }) => tracks(14, turn), head: (_, back) => (back ? HEAD : DIZZY), torso: () => TORSO, wheel: ({ turn }) => wheel(turn), arm: () => ARM, crane: () => CRANE, jet: () => JET, mech: () => MECH, leg: () => LEG }

// All the pieces of the next one come flying in and find their places
const assemble = function* ({ world, him, story, add, drop, pose, wait, puff, grow }) {
  pose('rest')
  yield* wait(0.5)
  const parts = PARTS[story.level].map(([name, x, y], n) => {
    const way = (n * Math.PI * 2) / PARTS[story.level].length + 0.6
    const from = { x: him.x + Math.cos(way) * 62, y: 24 + Math.sin(way) * 34 }
    return add({ ...from, from, home: [x, y], free: true, front: true, turn: way * 3, draw: (to, one) => {
      const rows = PICTURE[name]({ turn: 0 }, true)
      stamp(to, turned(rows, one.turn, [(rows[0].length - 1) / 2, rows.length / 2], Math.round(one.x), world.row(one.y) - Math.floor(rows.length / 2), name === 'jet' && x > 0 ? -1 : 1))
    } })
  })
  // They hang around it for a moment, then one after the other snaps into place
  yield* wait(0.9, (t) => parts.forEach((one, n) => {
    one.x = one.from.x + (him.x + Math.cos(n * 2.1 + t) * 27 - one.from.x) * t
    one.y = one.from.y + (16 + Math.sin(n * 2.1 + t) * 12 - one.from.y) * t
    one.turn += 0.05
  }))
  for (const one of parts) {
    const at = { x: one.x, y: one.y, turn: one.turn }
    yield* wait(0.26, (t) => Object.assign(one, { x: at.x + (him.x + one.home[0] - at.x) * t, y: at.y + (one.home[1] - at.y) * t, turn: at.turn * (1 - t) }))
    world.burst('spark', him.x + one.home[0], one.home[1] + 4, 5, 60, 26, 0.5)
    world.shake = 0.08
  }
  story.gone = true
  yield* wait(0.25)
  parts.forEach(drop)
  story.gone = false
  puff()
  grow(true)
  pose('rest')
  yield* wait(0.6)
  pose('cheer')
  yield* wait(0.4)
}

export default {
  id: 3,
  name: 'Robot',
  levels: ['Small, on tracks, with one eye and a spring', 'It has grown, and has two arms', 'With a crane, and a drone it built itself', 'Jet wings. Floats over everything', 'A giant. Doesn’t walk around things'],
  icon: ['....#....', '....#....', '#########', '#.......#', '#..#..#.#', '#..#..#.#', '#.......#', '#########', '.#######.', '.##...##.', '..#####..', '...###...', '..##.##..', '..#...#..', '..##.##..', '...###...'],
  // The giant takes its time, its steps are heavy
  pace: ({ level }) => [[], [4, 18], [4, 22], [4, 20], [3, 30], [6, 19]][level],
  high: (level) => TALL[level],
  fall: ({ level }) => ({ bounce: 0.2, from: 140, ...(level === 5 && { up: 90 }) }),
  home: 1,
  sees: ({ level }) => [0, 9, 9, 10, 36, 25][level],
  barrel(world, barrel, until) {
    const { level, him } = world
    if (level === 5 && until < 1.1) {
      world.lifts = { thing: barrel }
      return world.do('laser')
    }
    if (level === 4) {
      if (until > 1) return
      world.lifts = { top: 12 }
      return world.do('hover')
    }
    if (level === 3) {
      if (until > 0.45) return
      world.lifts = { thing: barrel }
      barrel.rolls = 0
      return world.do('carry')
    }
    if (until < 0.52) spring(world, him.y + 13)
  },
  meet(world, side, top, thing) {
    const { level, him } = world
    if (level === 5) {
      world.lifts = { thing }
      return world.do('stomp')
    }
    if (level === 4) {
      world.lifts = { top: thing.high }
      return world.do('hover')
    }
    // One step after the other
    const next = world.floor(him.x + side * 9)
    spring(world, next > him.y + 3 ? next : top)
  },
  edge: (world) => spring(world, world.him.y - 2),
  states: STATES,
  stories: {
    2: assemble,
    // It builds itself somebody to talk to
    *3({ world, him, story, add, drop, pose, wait, walk, love, grow }) {
      const HALF = [['##########'], ['..######..', '.#::##::#.', '.#::##::#.', '..######..'], ['....##....', '..######..', '.#::##::#.', '.#::##::#.', '..######..', '..#....#..'], DRONE[0]]
      yield* walk(0.7)
      const bench = add({ rows: ['################', '.#............#.', '.#............#.', '.#............#.'], x: him.x + 17, free: true })
      const work = add({ rows: HALF[0], x: him.x + 17, y: 4, free: true })
      pose('plant')
      yield* wait(2.4, (t) => {
        // Hammers away, and there is more of it every time
        story.since = 0.3
        him.y = Math.abs(Math.sin(t * Math.PI * 9)) * 2
        work.rows = HALF[Math.min(3, Math.floor(t * 4))]
        if (world.random() < 0.35) world.burst('spark', work.x, 9, 2, 60, 30, 0.4)
      })
      him.y = 0
      pose('stand')
      yield* wait(0.35)
      // It flies! Once around its maker
      const from = { x: work.x, y: work.y }
      work.front = true
      work.draw = (to, one, time) => stamp(to, dotsOf(pick(DRONE, time * 14), Math.round(one.x) - 5, world.row(one.y)))
      yield* wait(0.5, (t) => (work.y = from.y + t * 18))
      love(him.x - 2, 23)
      yield* wait(1.4, (t) => {
        const way = t * Math.PI * 3
        work.x = him.x + Math.cos(way) * 17
        work.y = 22 + Math.sin(way) * 5
        work.front = Math.sin(way) < 0
      })
      drop(bench)
      drop(work)
      grow()
      world.friends = [{ x: work.x, y: work.y }]
      yield* wait(0.8)
    },
    4: assemble,
    5: assemble
  },
  along(world, dt) {
    const { him, level } = world
    if (!['sit', 'rise'].includes(him.does)) him.parts = null
    if (him.does !== 'spring') him.tall = 0
    if (level === 5) crushes(world)
    // You can feel it walk
    const foot = Math.floor((him.stride * 0.9) / Math.PI)
    if (level === 5 && foot !== him.foot && him.does === 'walk' && him.pace > 1.5) world.dust(him.x + (foot & 1 ? -5 : 5), 0, 3, 11)
    him.foot = foot
    if (level === 4 && !['held', 'sit', 'rise', 'rest'].includes(him.does) && world.random() < dt * 40) for (const a of [-9, 9]) world.bits.push({ kind: 'fire', x: him.x + a, y: him.y + 8, vx: 0, vy: -34, life: 0.2 })
    if (level < 3) return
    const buddy = (world.friends = world.friends || [{ x: him.x - 18, y: 22 }])[0]
    buddy.x += (him.x - him.side * [0, 0, 0, 17, 24, 25][level] - buddy.x) * Math.min(1, dt * 2.6)
    buddy.y += (him.y + (level === 5 ? 27 : 19) + Math.sin(world.way * 0.2 + him.since * 2) * 2 - buddy.y) * Math.min(1, dt * 4)
  },

  draw(world, time, to) {
    const { him, level, friends } = world
    const { does, side, tall = 0 } = him
    if (friends) stamp(to, dotsOf(pick(DRONE, time * 14), Math.round(friends[0].x) - 5, world.row(friends[0].y)))
    const x = Math.round(him.x)
    const base = world.row(him.y)
    if (him.parts) {
      // In pieces, and each one back to its place
      const back = does === 'rise' ? between(0, him.since / 0.6, 1) : 0
      him.parts.forEach((part) => {
        const rows = PICTURE[part.name](part, does === 'rise')
        const [px, py] = [part.x + (him.x + part.home[0] - part.x) * back, part.y + (him.y + part.home[1] - part.y) * back]
        const wide = rows[0].length
        stamp(to, turned(rows, part.turn * (1 - back), [(wide - 1) / 2, rows.length / 2], Math.round(px), world.row(py) - Math.floor(rows.length / 2), part.name === 'jet' && part.home[0] > 0 ? -1 : 1))
      })
      return
    }
    const asleep = does === 'rest'
    const beep = asleep ? (time % 2 < 0.3 ? ':' : 'x') : time % 1 < 0.5 ? 'o' : ':'
    const antenna = [`${beep}${beep}`, '##', '##']
    const spin = does === 'held' ? time * 16 : him.stride * 2.2
    const jump = does === 'cheer' ? Math.round(Math.abs(Math.sin(him.since * 9)) * (level === 5 ? 2 : 4)) : 0
    const up = Math.round(tall) + jump
    const held = does === 'held'
    // Everything hangs from its top when you hold it
    const top = held ? world.row(world.hand?.y ?? him.y + TALL[level]) : 0
    const hang = (dots) => (held ? dots.map(([a, b, tone]) => [a + Math.round(Math.sin(him.swing) * (b - base + TALL[level])), top + Math.round(Math.cos(him.swing) * (b - base + TALL[level])), tone]) : dots)
    const kick = held ? Math.round(Math.sin(time * 13)) : 0
    const pole = (from) => Array.from({ length: Math.max(0, Math.round(tall) + 2) }, (_, y) => [[x, from - y, (y >> 1) & 1 ? 4 : 1], [x + 1, from - y, 1], [x - 1, from - y, 1]]).flat()

    if (level === 1) {
      const bob = does === 'walk' && him.pace > 1.5 ? Math.floor(him.stride * 2) & 1 : 0
      const eye = asleep ? SMALL.map((row) => row.replace(':::##:', '::::::')).map((row, y) => (y === 5 ? '..#::###:#..' : row)) : does === 'cheer' ? SMALL.map((row, y) => (y === 4 ? '..#::#:##:..'.replace(':..', '#..') : row)) : SMALL
      return stamp(to, hang([...pole(base - 3), ...dotsOf(tracks(14, spin * 0.5), x - 7, base - jump), ...dotsOf(eye.map((row) => row.replace('oo', beep + beep)), x - 6, base - 3 - up - bob, side)]))
    }
    if (level === 5) {
      // Two legs that really walk
      const go = ['walk', 'laser'].includes(does) && him.pace > 1.5 && does === 'walk'
      const phase = him.stride * 0.9
      const step = [0, 1].map((n) => (go ? Math.round(Math.max(0, Math.sin(phase + n * Math.PI)) * 3) : 0))
      const stomps = does === 'stomp'
      const raised = stomps ? world.lifts.up : 0
      const sway = go ? Math.round(Math.abs(Math.sin(phase))) : asleep ? -1 : 0
      const face = asleep ? OFF : does === 'cheer' ? GLAD : HEAD
      const chest = base - 7 - sway - jump
      // It leans back to get its foot up
      const lean = Math.round(raised * 3)
      const dots = hang([...dotsOf(LEG, x - 8 + kick, base - step[0] - jump, 1), ...(stomps ? [] : dotsOf(LEG, x + 2 - kick, base - step[1] - jump, 1)), ...dotsOf(MECH, x - 15 - lean, chest), ...dotsOf(face, x - 4 - lean + (side > 0 ? 0 : -1), chest - 8)])
      stamp(to, dots)
      if (stomps) {
        // The thigh, and the foot in front of everything
        const [a, b] = [Math.round(raised * 9), Math.round(raised * 16)]
        if (raised > 0.2) stamp(to, band([[x + 3 - lean, chest - 1], [x + 5 + a, base - b - 6]], () => 6))
        stamp(to, dotsOf(LEG, x + 2 + a, base - b, 1))
      }
      if (does === 'laser' && world.lifts.beam) for (const [a, b] of [[x + 12, chest - 11], [x + 5, chest - 10]]) for (let k = a; k < world.lifts.thing.x + 3; k++) { set(to, k, b - 1, 4); set(to, k, b, k & 1 ? 4 : 1); set(to, k, b + 1, 4) }
      return
    }
    const jets = level === 4
    if (jets && !held && !asleep) shade(to, world, him.x, 9)
    const float = jets && !asleep && !held ? 5 + Math.round(Math.sin(time * 3)) : 0
    const bob = !jets && does === 'walk' && him.pace > 1.5 ? Math.floor(him.stride * 1.6) & 1 : 0
    const chest = base - 7 - up - bob - float + (asleep ? 1 : 0) + (jets ? 3 : 0)
    const dots = []
    if (!jets) dots.push(...pole(base - 5), ...dotsOf(wheel(spin), x - 3, base - jump))
    else dots.push(...dotsOf(JET, x - 13, chest + 3, 1), ...dotsOf(JET, x + 5, chest + 3, -1), ...dotsOf(['.#####.', '..#x#..', '...#...'], x - 3, chest + 3))
    dots.push(...dotsOf(TORSO, x - 3, chest))
    const wave = does === 'cheer' && Math.floor(time * 8) & 1
    const high = does === 'cheer' || does === 'fly' || held
    const reach = does === 'plant'
    if (!jets) {
      if (level === 2) dots.push(...dotsOf(high ? ARM_UP : ARM, x - 5, chest + 1 - (wave ? 1 : 0) + kick, 1))
      if (reach && side > 0) dots.push(...dotsOf(['######', '....##'], x + 4, chest - 1))
      else dots.push(...dotsOf(high ? ARM_UP : ARM, x + (level === 3 && side < 0 ? -5 : 4), chest + 1 - (wave ? 2 : 0) - kick, level === 3 && side < 0 ? 1 : -1))
      if (level === 3 && does !== 'carry') dots.push(...dotsOf(CRANE, x + (side > 0 ? -9 : -7), chest - 1, side))
      if (does === 'carry') {
        const { thing } = world.lifts
        const [ax, ay] = [thing.x + thing.wide / 2, world.row(thing.y + thing.high)]
        const [sx, sy] = [x - 6, chest - 1]
        for (let t = 0; t <= 1; t += 0.03) {
          const bend = Math.sin(t * Math.PI) * 9
          for (const k of [0, 1]) dots.push([Math.round(sx + (ax - sx) * t) + k, Math.round(sy + (ay - sy) * t - bend), 1])
        }
        dots.push(...dotsOf(['.###.', '##.##', '#...#'], Math.round(ax) - 2, Math.round(ay) + 1))
      }
    }
    const face = asleep ? OFF : does === 'cheer' ? GLAD : HEAD
    dots.push(...dotsOf(face, x - 4, chest - 4, side), ...dotsOf(antenna, x - (side > 0 ? 1 : 0), chest - 10))
    stamp(to, hang(dots))
  }
}
