import { band, between, set } from '../pen'

// What more than one of them needs: somebody small who runs behind, and a cloth in the wind

// Runs behind at a distance, jumps by itself, and doesn't like it when you take its friend away. ahead: where there is no room
// behind, it runs this far in front instead
export function runs(world, one, dt, { behind, jump = 0, quick = 2.4, ahead: front = 0 }) {
  const { him } = world
  const me = one || { x: him.x - him.side * behind, y: 0, vy: 0, side: 1, stride: 0 }
  const place = him.x - him.side * behind
  const room = place > 4 && place < world.wide - 5
  const gap = (front && !room ? him.x + him.side * front : between(5, place, world.wide - 6)) - me.x
  const speed = Math.abs(gap) < 1.5 ? 0 : Math.sign(gap) * between(14, Math.abs(gap) * quick, 70)
  const x = me.x + speed * dt
  const ahead = world.floor(x + Math.sign(speed || 1) * (6 + world.rush * 0.14))
  const barrel = world.things.find((thing) => thing.rolls && !thing.y && thing.x > me.x && thing.x - me.x < 11)
  if (me.y <= world.floor(me.x) + 0.5 && !me.vy) {
    if (ahead - me.y > 1) me.vy = world.jump(ahead - me.y + 4)
    else if (barrel) me.vy = 78
    else if (jump && him.does === 'held' && world.random() < dt * 2.5) me.vy = jump
  }
  if (ahead - me.y < 2) me.x = x
  me.side = speed ? Math.sign(speed) : him.side
  me.stride += ((Math.abs(speed) + world.roll) * dt) / 5
  me.vy -= world.FALL * dt
  me.y += me.vy * dt
  const floor = world.floor(me.x)
  if (me.y <= floor) {
    me.y = floor
    me.vy = 0
  }
  me.air = me.y > floor + 1
  me.still = !speed && world.roll < 2 && !me.air
  return me
}

// A cloth on a string of points, tied at the neck. The air holds it back, so it streams behind him wherever he goes: ahead, up or
// down. wind: how strong the air is for how fast he goes, falls: how heavy it is
const LINK = 2.3
export function blow(world, dt, points, { wind = 2.6, falls = 70 } = {}) {
  const { him, neck, clock } = world
  if (!world.cape || world.cape.length !== points) world.cape = Array.from({ length: points }, (_, n) => ({ x: neck.x - him.side * (n + 1) * 1.6, y: neck.y - (n + 1) * 1.6, vx: 0, vy: 0 }))
  // The air stands still over the ground, and that rolls to the left
  const speed = world.story ? him.pace || 0 : world.roll + world.rush
  const low = Math.min(world.floor(him.x), him.y) + 1
  let from = neck
  world.cape.forEach((point, n) => {
    const { x, y } = point
    point.vx += (-speed * wind - point.vx) * 7 * dt
    point.vy += ((Math.sin(clock * 9 - n * 1.2) * Math.min(28, 2 + speed * 2.2) - point.vy) * 7 - falls) * dt
    point.x += point.vx * dt
    point.y += point.vy * dt
    // Never longer than it is
    const [a, b] = [point.x - from.x, point.y - from.y]
    const far = Math.hypot(a, b) || 1
    point.x = from.x + (a / far) * LINK
    point.y = Math.max(low, from.y + (b / far) * LINK)
    if (dt) {
      point.vx = between(-260, (point.x - x) / dt, 260)
      point.vy = between(-260, (point.y - y) / dt, 260)
    }
    from = point
  })
}
// thick: how wide it is at its end
export const cloth = (world, thick, lift = 0) => band([world.neck, ...(world.cape || [])].map(({ x, y }) => [x, world.high - 1 - y - lift]), (far) => thick * (0.55 + 0.45 * far))

// A vehicle whose driver has been taken out: it follows him about
export function follows(world, car, dt) {
  const { him } = world
  const me = car || { x: him.x, y: 0, side: 1, stride: 0 }
  const gap = him.x - me.x
  return { x: me.x + between(-46, gap * 2, 46) * dt, y: Math.max(world.floor(me.x), me.y - 70 * dt), side: me.side, stride: me.stride + (gap * me.side * dt) / 4 }
}

// Dots around 0, 0 turned by an angle, up counts as positive. Turning leaves holes: one with neighbours on both sides is filled
export function onto(dots, angle) {
  if (!angle) return dots
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  const seen = new Map()
  dots.forEach(([a, b, tone]) => seen.set(Math.round(a * c + b * s) * 1000 + Math.round(-a * s + b * c), tone))
  ;[...seen.keys()].forEach((at) => {
    if (!seen.has(at + 1000) && seen.has(at + 2000)) seen.set(at + 1000, seen.get(at))
    if (!seen.has(at + 1) && seen.has(at + 2)) seen.set(at + 1, seen.get(at))
  })
  return [...seen].map(([at, tone]) => {
    const a = Math.round(at / 1000)
    return [a, at - a * 1000, tone]
  })
}

// The shadow of something that flies, so that you can see that it does. half: how wide to each side
export function shade(to, world, x, half) {
  const ground = world.row(world.floor(x))
  for (let a = -half; a <= half; a++) {
    if ((a + half) % 2 === 0) set(to, Math.round(x) + a, ground, 1)
    else if (Math.abs(a) < half - 2) set(to, Math.round(x) + a, ground - 1, 1)
  }
}

/* Vehicles never jump. They climb over things like somebody on a rock: a wheel finds a hold and pulls itself up, slips back a
   little and tries again. Then the next wheel, and the same the other way round.
   wheels: { name: how far it is ahead of the middle }, strong: how fast one pulls itself up, quick: how fast it drives on.
   world.crawls has how high each of them is. Gives back whether all of them are over it */
export function crawl(world, dt, wheels, strong, quick) {
  const { him, crawls } = world
  const all = Object.entries(wheels)
  const pull = strong * (0.5 + Math.sin(him.since * 10))
  let held = false
  for (const [name, far] of all) {
    const x = him.x + far
    const wall = Math.max(world.floor(x), world.floor(x + 4))
    const now = crawls[name]
    if (now < wall - 0.5) {
      crawls[name] = between(0, now + pull * dt, wall)
      if (world.random() < dt * 16) world.bits.push({ kind: pull < 0 ? 'splinter' : 'dust', x: x + 3, y: now, vx: -14 - world.random() * 14, vy: 10, life: 0.5, falls: true })
      if (now < wall - 2) held = true
    } else crawls[name] = Math.max(wall, now - 48 * dt)
  }
  world.go(held ? 0 : quick, dt)
  him.stride += dt * (held ? 3.4 : 2.2)
  const clear = world.floor(him.x) < 1 && all.every(([name, far]) => crawls[name] < 0.25 && world.floor(him.x + far) < 1 && world.floor(him.x + far + 4) < 1)
  return clear || him.since > 20
}
// Too heavy for a box. When it comes down on one, nothing is left of that
export function crushes(world) {
  const { him, things } = world
  if (him.does !== 'walk' || him.y < 5) return
  things.filter((thing) => !thing.rolls && !thing.through && thing.x < him.x + 5 && thing.x + thing.wide > him.x - 5).forEach((thing) => world.smash(thing))
  world.dust(him.x, 0, 12, 34)
  world.shake = 0.3
  him.y = 0
}
// All of them where it is now
export const onWheels = (world, wheels) => (world.crawls = Object.fromEntries(Object.keys(wheels).map((name) => [name, world.him.y])))
