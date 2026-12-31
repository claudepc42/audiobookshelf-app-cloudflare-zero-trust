import { landOf, landscape, LOOKS } from './lands'
import { dotsOf, grid, GROUND, round, set, stamp } from './pen'
import { sky } from './sky'
import { props } from './stories'
import { barrel, BOOKS, CRATE, FLAT, GATE, LAMP, PENNANT, PINCERS, POLE, SLEEPY, STAR } from './things'

/* Draws the little world into a grid of dots: 0 is see-through, 1 to 4 are the four greens from dark to light. The stage turns
   that into a picture, see ui/Stage.vue. Whoever goes along draws himself, see who/. */
const TONES = { '#': 1, x: 2, o: 3, ':': 4 }

function gate(to, world, x, lit, flash) {
  const base = world.high - 1
  stamp(to, dotsOf(GATE, Math.round(x) - 10, base))
  const top = base - GATE.length + 1
  for (let k = 0; k < LAMP.wide; k++) set(to, Math.round(x) - 10 + LAMP.x + k, top + LAMP.y, lit ? 4 : 2)
  if (!flash) return
  // The lamp shines
  for (let k = 0; k < 7; k++) {
    const way = Math.PI + (k * Math.PI) / 6
    for (let r = 6; r < 6 + flash; r += 2) set(to, Math.round(x + Math.cos(way) * r), Math.round(top + 1 + Math.sin(way) * r * 0.8), 4)
  }
}
// How far the light of a lamp reaches that has just gone on
const shining = ({ lit }) => (lit ? Math.min(16, (1.7 - lit) * 24) * Math.min(1, lit * 3) : 0)

function flag(to, world, one, time) {
  const x = Math.round(world.at(one.share) + world.shift) + 5
  const base = world.high - 1
  if (one.up <= 0) return one.planted ? stamp(to, [[x, base, 1], [x, base - 1, 1], [x, base - 2, 1]]) : undefined
  const pole = Math.round(3 + (POLE - 3) * Math.min(1, one.up * 1.6))
  const dots = Array.from({ length: pole }, (_, y) => [x, base - y, 1])
  if (one.up > 0.5) PENNANT.forEach((row, y) => [...row].forEach((dot, c) => dots.push([x + 1 + c, base - pole + 1 + y + (c > 2 ? Math.round(Math.sin(time * 5 + c * 0.9 + x) * 0.8) : 0), TONES[dot]])))
  stamp(to, dots)
}

const PICTURES = { crate: () => CRATE, crates: () => [...CRATE.map((row) => ' '.repeat(13) + row), ...CRATE.map((row) => row + row)], books: () => BOOKS, barrel: (thing) => barrel(thing.turn) }

function bit(to, { kind, life, size = 0 }, x, y) {
  if (kind === 'star') stamp(to, dotsOf(STAR, x - 1, y + 1), 1)
  else if (kind === 'splinter') stamp(to, [[x, y, 1], [x + 1, y, 3]])
  else if (kind === 'spark') (life * 12) % 2 < 1 ? set(to, x, y, 4) : stamp(to, [[x - 1, y, 4], [x + 1, y, 4], [x, y - 1, 4], [x, y + 1, 4]], 0)
  else if (kind === 'bubble') {
    const r = life < 0.12 ? size + 1.5 : size
    for (let a = 0; a < 20; a++) if (life > 0.12 || a % 3 === 0) set(to, Math.round(x + Math.cos((a * Math.PI) / 10) * r), Math.round(y + Math.sin((a * Math.PI) / 10) * r), 4)
    if (size > 2 && life > 0.12) set(to, x - 1, y - 1, 4)
  } else if (kind === 'feather') stamp(to, [[x, y, 4], [x + 1, y, 4], [x + 2, y - 1, 4]], 1)
  else if (kind === 'fire') stamp(to, life > 0.3 ? [[x, y, 4], [x + 1, y, 4], [x, y + 1, 3], [x + 1, y - 1, 4], [x - 1, y, 3]] : [[x, y, 4], [x + 1, y, 3]], life > 0.3 ? 2 : 0)
  else if (kind === 'smoke') {
    const r = life > 0.5 ? 2 : 1
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.hypot(a, b) <= r + 0.3 && (life > 0.35 || (a + b) & 1)) set(to, x + a, y + b, Math.hypot(a, b) > r - 0.6 ? 3 : 4)
  } else {
    set(to, x, y, 4)
    if (life > 0.25) set(to, x + 1, y, 4)
  }
}

// Only its shape, for what nobody should know yet
function shadow(world, to, time) {
  const before = to.dots.slice()
  to.dots.fill(0)
  world.figure.draw(world, time, to)
  for (let i = 0; i < to.dots.length; i++) to.dots[i] = to.dots[i] ? 1 : before[i]
}

// Night falls over everything, dot by dot, and somebody has the stage to himself. In the same way one sky turns into the next
const FALLS = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]

const TURNS = 1.2
function heaven(world, to, time) {
  const { id } = landOf(world.land)
  const { air } = world
  if (!air || air.wide !== to.wide || air.high !== to.high) world.air = sky(id, to.wide, to.high)
  else if (air.land !== id) world.air = Object.assign(sky(id, to.wide, to.high), { before: air.dots, began: time })
  const { dots, before, began } = world.air
  to.dots.set(dots)
  if (!before) return
  const done = (time - began) / TURNS
  if (done >= 1 || world.calm) world.air.before = null
  else for (let y = 0; y < to.high; y++) for (let x = 0; x < to.wide; x++) if (FALLS[y & 3][x & 3] >= done * 16) to.dots[y * to.wide + x] = before[y * to.wide + x]
}

const MOON = round(6, 0, (a, b, far) => (far > 6 ? '' : Math.hypot(a + 2, b + 1) < 1.6 || Math.hypot(a - 2, b - 2.5) < 1.3 || Math.hypot(a - 2.5, b + 2.5) < 0.9 ? 'o' : ':'))
function night(world, to, time) {
  const { wide, high, dusk } = world
  if (world.sky?.wide !== wide || world.sky.high !== high) world.sky = grid(wide, high)
  const { sky } = world
  sky.dots.fill(2)
  for (let k = 0; k < 26; k++) {
    const [x, y] = [Math.floor(((Math.sin(k * 91.7) + 1) / 2) * wide), Math.floor(((Math.sin(k * 37.3 + 1) + 1) / 2) * high * 0.62)]
    set(sky, x, y, Math.sin(time * 2 + k * 1.9) > 0.75 ? 4 : 3)
  }
  stamp(sky, dotsOf(MOON, wide - 28, Math.round(high * 0.46)), 0)
  landscape(sky, world, time, LOOKS.night, world.stage)
  for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) if (FALLS[y & 3][x & 3] < dusk * 16) to.dots[y * wide + x] = sky.dots[y * wide + x]
}
function scene(world, to, time) {
  const { him, story, figure } = world
  props(to, world, time, false)
  if (!story.gone) {
    const { does, since } = him
    Object.assign(him, { does: story.pose, since: story.since })
    if (story.white) {
      const before = to.dots.slice()
      to.dots.fill(0)
      figure.draw(world, time, to)
      for (let i = 0; i < to.dots.length; i++) to.dots[i] = to.dots[i] ? 4 : before[i]
    } else figure.draw(world, time, to)
    Object.assign(him, { does, since })
  }
  props(to, world, time, true)
}

export function paint(world, to, time) {
  const { him, figure } = world
  if (world.open) heaven(world, to, time)
  else to.dots.fill(0)
  const base = world.high - 1
  const chapter = world.wide - 26

  landscape(to, world, time, world.alone || world.open ? LOOKS.day : LOOKS.cover, world.scenery)

  // What stands still: the gates and the bookmarks
  for (let k = -1; k < 3 && !world.alone; k++) {
    const x = world.at(k) + world.shift
    if (x > -12 && x < world.wide + 12) gate(to, world, x, k < 1, k === 0 && world.shift ? shining(world) : 0)
  }
  if (Math.abs(world.shift) < chapter * 0.5) world.flags.forEach((one) => flag(to, world, one, time))

  world.things.forEach((thing) => {
    if (thing.kind === 'gate') return gate(to, world, thing.x + 10, thing.lit, thing.lit ? shining(world) : 0)
    const [x, y] = [Math.round(thing.x), base - Math.round(thing.y)]
    if (thing.becomes) return figure.thing?.(to, thing, x, y, time)
    const rows = thing.flat ? FLAT.map((row) => row.repeat(Math.ceil(thing.wide / 13)).slice(0, thing.wide)) : PICTURES[thing.kind](thing)
    // What burns gets darker
    stamp(to, dotsOf(thing.burns ? rows.map((row) => row.replace(/[:o]/g, (dot, n) => ((n + Math.floor(time * 9)) % 3 ? 'x' : dot))) : rows, x, y))
    figure.thing?.(to, thing, x, y, time)
  })

  if (world.dusk) night(world, to, time)
  if (world.story) scene(world, to, time)
  else if (world.secret) shadow(world, to, time)
  else figure.draw(world, time, to)
  if (him.does === 'held' && world.hand) stamp(to, dotsOf(PINCERS, Math.round(world.hand.x) - 4, base - Math.round(world.hand.y)))

  // Stars around the head, or how he sleeps
  const top = figure.head?.(world.level) || figure.high(world.level)
  if (him.does === 'sit' && !him.parts && figure.solid !== false) {
    for (let k = 0; k < 3; k++) {
      const way = him.since * 5.5 + (k * Math.PI * 2) / 3
      stamp(to, dotsOf(STAR, Math.round(him.x - him.side * 2 + Math.cos(way) * 8) - 1, base - Math.round(him.y) - top + 1 + Math.round(Math.sin(way) * 2)), 1)
    }
  }
  if (world.asleep) {
    for (let k = 0; k < 2; k++) {
      const up = (time * 0.35 + k * 0.5) % 1
      stamp(to, dotsOf(SLEEPY, Math.round(him.x + 5 + up * 7), base - Math.round(him.y) - top + 4 - Math.round(up * 13)))
    }
  }

  world.bits.forEach((one) => {
    const [x, y] = [Math.round(one.x), base - Math.round(one.y)]
    if (!figure.bit?.(to, one, x, y)) bit(to, one, x, y)
  })

  // The ground, with a pattern that rolls along
  const rolled = Math.floor(world.way)
  for (let y = 0; y < GROUND; y++) {
    for (let x = 0; x < world.wide; x++) {
      const square = ((x + rolled) >> 1) & 1
      to.dots[(world.high + y) * to.wide + x] = !y ? 1 : y === 3 || y === 4 ? (square ? 1 : 2) : y === 5 || y === 6 ? (square ? 2 : 1) : 2
    }
  }
  // Somebody heavy has stamped on it
  if (world.shake > 0 && Math.floor(world.shake * 40) & 1) to.dots.copyWithin(0, to.wide, to.dots.length)
}
