import { dotsOf, hung, pick, round, stamp, turned } from '../pen'
import { crushes, follows } from './shared'

/* The dinosaur. Starts as an egg that rolls along, hatches, and grows bigger with every level. And when the meteor comes, it
   gets on. */
const LEGS = {
  baby: [['..#...#.....', '..##..##....'], ['...#.#......', '...####.....']],
  young: [['....##.##.......', '....#...#.......', '....##..##......'], ['....#####.......', '.....##.#.......', '.....##.##......']],
  big: [
    ['.....#####..#####.........', '.....####....####.........', '.....###......###.........', '.....###......###.........', '.....#####....#####.......'],
    ['.....#####.######.........', '......####...#####........', '.......###.....###........', '.......###......###.......', '.......#####..............']
  ]
}
const BODY = {
  baby: ['...:::::....', '..:::::::...', '..:#::#::...', '.#########..', '.####:#####.', '.##########.', '.#######....', '..#####.....', '#.######....', '##.####.#...', '.########...', '..#####.....'],
  young: ['.......#######..', '......###:#####.', '......#########.', '......#####.....', '......########..', '#.....#####.....', '#....######.....', '##..########.#..', '##########..##..', '##########......', '.#########......', '..#######.......', '...######.......'],
  big: [
    '.............###########..',
    '............####:########.',
    '............#############.',
    '............#############.',
    '............#############.',
    '............#######:#:#:..',
    '............########......',
    '............###########...',
    '...........########ooo....',
    '#..........#######ooo.....',
    '#.........########ooo.....',
    '##.......#########oooo....',
    '##......###########oo####.',
    '###....############ooo.##.',
    '####..############ooo.....',
    '#################ooo......',
    '################oooo......',
    '.###############ooo.......',
    '..#############ooo........',
    '...############oo.........',
    '....#############.........'
  ]
}
// With its mouth wide open
const ROAR = {
  baby: ['...:::::....', '..:::::::...', '..:#::#::...', '.#########..', '.####:#####.', '.#####......', '.########...', '..#####.....', '#.######....', '##.####.#...', '.########...', '..#####.....'],
  young: ['.......#######..', '......###:#####.', '......#########.', '......####......', '......####......', '#.....#######...', '#....######.....', '##..########.#..', '##########..##..', '##########......', '.#########......', '..#######.......', '...######.......'],
  big: [
    '.............###########..',
    '............####:########.',
    '............#############.',
    '............#############.',
    '............#############.',
    '............########:#:...',
    '............######........',
    '............######........',
    '............#######:#.....',
    '...........###########....',
    '#..........########ooo....',
    '##.......#########oooo....',
    '##......###########oo####.',
    '###....############ooo.##.',
    '####..############ooo.....',
    '#################ooo......',
    '################oooo......',
    '.###############ooo.......',
    '..#############ooo........',
    '...############oo.........',
    '....#############.........'
  ]
}
// So cool that nothing burns him
const SHADES = ['::::::::::', '.:###::##:', '..:::..::.']
const meteor = (turn) => round(11, turn, (a, b, far) => {
  if (far > 11.1) return ''
  if (far > 9.8) return '#'
  const crater = [[-4, 3, 3], [4, -4, 2.6], [5, 4, 2], [-3, -5, 2.2], [0, 0, 1.6]].find(([u, v, r]) => Math.hypot(a - u, b - v) < r)
  return crater ? (Math.hypot(a - crater[0], b - crater[1]) > crater[2] - 1 ? '#' : 'x') : 'o'
})
const sizeOf = (level) => [null, null, 'baby', 'young', 'big', 'big'][level]
const TALL = [0, 13, 13, 16, 26, 26]
// How high it stands on the meteor
const ON = 23
const surfs = (world) => world.level === 5 && !['held', 'fly', 'sit', 'rise'].includes(world.him.does)

// Standing on its end or lying down, by how far it has rolled. far: how close it is to hatching
function egg(turn, far) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const rows = Array.from({ length: 15 }, (_, y) =>
    Array.from({ length: 15 }, (__, x) => {
      const [a, b] = [x - 7, y - 7]
      const u = a * c + b * s
      const v = -a * s + b * c
      const wide = v < 0 ? 4.7 - v * -0.12 : 4.9
      const edge = Math.hypot(u / wide, v / 6.3)
      if (edge > 1.02) return '.'
      if (edge > 0.8) return '#'
      // Cracks, more and more of them
      if (far > 0.35 && Math.abs(v + 1.5 - Math.abs(((u + 9) % 3) - 1.5)) < 0.5 && Math.abs(u) < far * 5) return '#'
      return Math.hypot(u + 1.4, v - 2.4) < 1.5 || Math.hypot(u - 1.7, v - 0.2) < 1.1 || Math.hypot(u + 0.5, v + 3.6) < 1 ? 'o' : ':'
    }).join('')
  )
  while (!/[^.]/.test(rows[rows.length - 1])) rows.pop()
  return rows
}

// The meteor with its tail of fire, which is always on the move
function blazes(to, mx, my, time) {
  const tail = []
  for (let y = -10; y <= 10; y++) {
    // Three tongues of fire
    const long = 7 + Math.max(0, Math.cos(y * 0.9 + 0.2)) * (17 - Math.abs(y) * 0.6) * (0.8 + 0.2 * Math.sin(time * 14 + y))
    for (let a = 0; a < long; a++) tail.push([mx - 7 - a, my - 10 + y, a < long * 0.6 ? 4 : 3])
  }
  stamp(to, tail, 1)
  stamp(to, dotsOf(meteor(time * 1.2), mx - 11, my))
}
// Nothing is left of it
function crash(world, thing) {
  world.smash(thing)
  world.burst('fire', thing.x + thing.wide / 2, 7, 12, 90, 50, 0.6)
  world.shake = 0.3
}

// Something good to eat, bite by bite
const MEAT = [
  ['...####......', '..#oooo#.....', '.#oxxooo#....', '.#oxooooo#...', '.#ooooooo##..', '..#ooooo#::#.', '...#####:##:#', '.........#:#.', '..........#..'],
  ['.......#.....', '......#o#....', '.....#ooo#...', '....#ooooo#..', '.....#oooo##.', '..#ooooo#::#.', '...#####:##:#', '.........#:#.', '..........#..'],
  ['.............', '.............', '.............', '.............', '..##....###..', '.#::####:::#.', '#:##::::##:#.', '.#.#####..#..', '.............']
]
function* eats({ world, him, story, add, drop, pose, wait, comes, love }, many) {
  const meals = Array.from({ length: many }, (_, n) => add({ rows: MEAT[0], x: him.x + 56 + n * 13 }))
  yield* wait(0.3)
  for (const meal of meals) {
    yield* comes(meal, 13)
    for (const bite of [1, 2]) {
      pose('cheer')
      yield* wait(0.26, () => (story.since = 0))
      meal.rows = MEAT[bite]
      world.burst('splinter', meal.x, 5, 4, 40, 26, 0.5)
      pose('stand')
      yield* wait(0.2)
    }
    drop(meal)
  }
  love(him.x - 2, him.y + 17)
  yield* wait(0.5)
}

export default {
  id: 4,
  name: 'Dinosaur',
  // Nobody should know before it has hatched
  nameAt: (level) => (level < 2 ? 'Mystery egg' : 'Dinosaur'),
  levels: ['An egg. What could be in there?', 'It has hatched! Small, and not good at jumping', 'It grows, and jumps', 'All grown up. The ground shakes when it lands', 'The meteor came. It got on'],
  home: 5,
  icon: ['....####....', '..##....##..', '..#......#..', '.#...##...#.', '.#...##...#.', '#.........##', '#.......#..#', '#..#.......#', '#......##..#', '.#.....##.#.', '..#......#..', '...######...'],
  // The egg rolls, the small one trips along, and the meteor is about as quick as it gets
  pace: ({ level }) => [[], [4, 20], [6, 18], [5, 26], [5, 21], [4, 38]][level],
  high: (level) => TALL[level],
  clumsy: 2,
  fall: ({ level }) => (level === 1 ? { bounce: 0.58, from: 42 } : level > 3 ? { bounce: 0.15, from: 150, up: 100 } : {}),
  sits: 1.4,
  sees: ({ level }) => (level === 5 ? 15 : level === 4 ? 15 : 0),
  // Quite heavy by now
  lands(world) {
    if (world.level < 4) return
    world.shake = 0.4
    world.dust(world.him.x, world.him.y, 16, 40)
    if (world.story) return
    world.do('roar')
    return true
  },
  states: {
    // Everybody should know who it was
    roar(world, dt) {
      world.go(0, dt)
      if (world.him.since > 0.75) world.do('walk')
    }
  },
  brakes: ({ level }) => level === 5,
  barrel(world, barrel, until) {
    const { level } = world
    if (level === 5) return until < 0.3 && crash(world, barrel)
    if (level === 4) return until < 0.34 && world.hop(84)
    if (!barrel.trips && until < 0.22) return world.hop(76)
    if (barrel.trips && until < 0.02) return world.knock()
  },
  meet(world, side, top, thing) {
    const { level, him } = world
    if (level === 5) return crash(world, thing)
    if (level === 4) return world.over(thing, 6, 10)
    // The first try of a small one is not high enough
    if (level === 2 && !thing.tried) {
      thing.tried = true
      return world.hop(world.jump(7), 1)
    }
    world.hop(world.jump(top - him.y + 4), 13 + world.roll)
  },
  stories: {
    // It knocks from inside
    *2({ world, him, pose, wait, puff, grow }) {
      yield* wait(0.5)
      for (const knock of [0.5, 0.75, 1]) {
        pose('stand')
        world.far = knock
        yield* wait(0.35)
        pose('sit')
        yield* wait(0.75 - knock * 0.2, (t) => (him.y = Math.abs(Math.sin(t * Math.PI * 2)) * knock * 4))
        him.y = 0
      }
      world.shake = 0.15
      puff()
      world.burst('splinter', him.x, 8, 12, 90, 60, 0.9)
      grow(true)
      pose('stand')
      yield* wait(0.5)
      // Its very first roar
      pose('cheer')
      yield* wait(0.7)
    },
    *3(scene) {
      yield* eats(scene, 1)
      yield* scene.flicker(1.4)
      scene.grow()
      scene.pose('cheer')
      yield* scene.wait(0.6)
    },
    *4(scene) {
      yield* eats(scene, 3)
      yield* scene.flicker(1.4)
      scene.grow()
      scene.world.shake = 0.5
      scene.pose('cheer')
      yield* scene.wait(0.8)
    },
    // The meteor comes. Everybody else ran
    *5({ world, him, story, add, drop, pose, wait, sign, grow, leap, WOW }) {
      const burning = (to, one, time) => blazes(to, Math.round(one.x), world.row(one.y), time)
      const rock = add({ x: him.x + 74, y: world.high + 26, free: true, draw: burning, turn: 0 })
      pose('stand')
      yield* wait(0.4)
      yield* sign(WOW, 0.5)
      // The glasses first
      const cool = add({ rows: SHADES, x: him.x + 6, y: world.high + 4, free: true, front: true })
      yield* wait(0.5, (t) => (cool.y = world.high + 4 - (world.high + 4 - 19) * t))
      yield* wait(0.2)
      const from = { x: rock.x, y: rock.y }
      yield* wait(0.9, (t) => {
        rock.x = from.x + (him.x + 26 - from.x) * t
        rock.y = from.y + (1 - from.y) * t * t
      })
      world.shake = 0.5
      world.dust(rock.x, 0, 14, 40)
      world.burst('fire', rock.x, 4, 10, 90, 40, 0.6)
      drop(cool)
      rock.free = false
      yield* leap(rock, 0.7, 14, ON)
      drop(rock)
      him.y = 0
      grow(true)
      pose('walk')
      yield* wait(0.9)
      void story
    }
  },
  along(world, dt) {
    const { him } = world
    if (world.level < 5) return
    crushes(world)
    // Without him it waits below
    world.car = surfs(world) ? { x: him.x, y: him.y, side: 1, stride: him.stride } : follows(world, world.car, dt)
    if (world.random() < dt * 12) world.bits.push({ kind: 'spark', x: world.car.x - 24, y: world.car.y + 4 + world.random() * 18, vx: -46 - world.random() * 40, vy: 4 + world.random() * 8, life: 0.5 })
    if (world.random() < dt * 6) world.bits.push({ kind: 'smoke', x: world.car.x - 26, y: world.car.y + 6 + world.random() * 14, vx: -26, vy: 7, life: 0.8 })
  },

  draw(world, time, to) {
    const { him, level } = world
    const { does, side } = him
    const x = Math.round(him.x)
    let base = world.row(him.y)
    // On a small phone a smaller one, or its head would be out of the picture
    const size = level === 5 && world.high < 53 ? 'young' : sizeOf(level)
    if (level === 5) {
      const car = world.car || him
      const low = does === 'rest' ? 0 : 2 + Math.sin(time * 3)
      const [mx, my] = [Math.round(car.x), world.row(car.y + low)]
      blazes(to, mx, my, time)
      if (surfs(world)) base = my - ON + 2
    }
    if (level === 1) {
      const wobble = does === 'sit' || does === 'rise' ? Math.sin(him.since * 13) * 0.7 * Math.max(0, 1.5 - him.since) : does === 'rest' ? Math.sin(time * 1.4) * (time % 5 < 1.2 ? 0.12 : 0) : 0
      const hop = does === 'cheer' ? Math.round(Math.abs(Math.sin(him.since * 9)) * 6) : does === 'plant' ? Math.round(Math.abs(Math.sin(him.since * 5)) * 4) : 0
      const turn = does === 'held' ? him.swing * -1 : does === 'fly' ? -him.turn : does === 'walk' || does === 'hop' ? him.stride * 0.95 * side : does === 'cheer' ? him.since * 9 : wobble
      const rows = egg(turn, world.far)
      if (does === 'held') {
        const top = world.row(world.hand?.y ?? him.y + 13)
        stamp(to, dotsOf(rows, x - 7 + Math.round(Math.sin(him.swing) * 8), top + Math.round(Math.cos(him.swing) * 7) + 6))
      } else stamp(to, dotsOf(rows, x - 7, base - hop))
      return
    }
    const roars = does === 'cheer' || does === 'roar' || (does === 'held' && time % 0.6 < 0.3)
    let body = roars && ROAR[size] ? ROAR[size] : BODY[size]
    if (world.asleep || (does === 'sit' && him.since < 0.7)) body = body.map((row) => row.replace(/#:#/, '###'))
    const wide = body[0].length
    const legs = does === 'hop' ? LEGS[size][1] : does === 'walk' && level < 5 && him.pace > 1.5 ? pick(LEGS[size], him.stride * (level > 3 ? 1.1 : 1.9)) : does === 'held' ? pick(LEGS[size], time * 7) : LEGS[size][0]
    const down = ['sit', 'rest'].includes(does)
    // On its tail, the legs stretched out in front
    const sprite = down ? [...body, '.'.repeat(Math.round(wide * 0.38)) + '#'.repeat(Math.round(wide * 0.5))] : [...body, ...legs]
    let dots = dotsOf(sprite, 0, 0)
    // Very relaxed
    if (level === 5 && !world.asleep) dots.push(...dotsOf(SHADES, size === 'big' ? 14 : 6, -sprite.length + (size === 'big' ? 4 : 3)))
    const put = (all) => all.map(([a, b, tone]) => [side > 0 ? x - Math.round(wide / 2) + a : x + Math.round(wide / 2) - 1 - a, base + b, tone])
    if (does === 'held') {
      const top = world.row(world.hand?.y ?? him.y + TALL[level])
      stamp(to, hung(put(dots).map(([a, b, tone]) => [a - side * Math.round(wide * 0.18), b - base + top + sprite.length, tone]), top, him.swing))
    } else if (does === 'fly' && him.spin) stamp(to, turned(sprite, (Math.round((him.turn * 2) / Math.PI) * Math.PI) / 2, [wide / 2, sprite.length / 2], x, base - Math.round(sprite.length / 2), side))
    else {
      const lift = does === 'cheer' ? Math.round(Math.abs(Math.sin(him.since * 8)) * (level > 3 ? 2 : 5)) : 0
      stamp(to, put(dots).map(([a, b, tone]) => [a, b - lift, tone]))
    }
  }
}
