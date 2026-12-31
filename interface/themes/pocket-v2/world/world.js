import { between } from './pen'
import { Scenery } from './lands'
import { change, tell } from './stories'
import { BOOKS } from './things'
import { figureOf } from './who'

/* The little world of the big player, without anything to see: who is where and does what. paint.js draws it.

   It only ever plays along. Nothing in here can move the place in your book.

   Everything is counted in dots and seconds. x goes to the right, y upwards from the ground. While the book plays, the ground
   rolls to the left with everything on it, and he walks to stay at his place: that is how far you are, from one gate to the
   other. Only the gates and the flags stand still, they are the map of the chapter. Whatever holds him up, a box, a barrel or
   your finger, he runs afterwards until he is back there.

   Who he is, see who/index.js. Everybody walks, can be picked up and thrown, plants flags, cheers and falls asleep. How they
   get past what stands in the way, and how they come down again, is up to each of them. */

const FALL = 190
const MARGIN = 11
const THINGS = {
  crate: { wide: 13, high: 13 },
  crates: { wide: 26, high: 26 },
  books: { wide: BOOKS[8].length, high: BOOKS.length },
  barrel: { wide: 12, high: 12, rolls: 17 },
  // A checkpoint on the way through the whole book. He walks through below
  gate: { wide: 20, high: 27, through: true }
}
const WALKING = ['walk', 'hop', 'held', 'fly', 'flutter', 'hover', 'flip', 'spring']

export class World {
  constructor({ random = Math.random } = {}) {
    this.random = random
    this.FALL = FALL
    this.wide = 120
    this.high = 48
    this.figure = figureOf(1)
    this.level = 1
    // Which landscape, see lands.js. open: with its sky and its hills, not in front of a cover
    this.land = 0
    this.open = false
    this.scenery = new Scenery(random)
    // How far it is to the next level, 0 to 1
    this.far = 0
    this.share = 0
    this.speed = 1
    this.playing = false
    // calm: nothing moves by itself, for those who asked their phone for that
    this.calm = false
    this.clear()
  }

  clear() {
    this.roll = 0
    // How much faster the ground goes by while he jumps ahead
    this.rush = 0
    this.way = 0
    this.clock = 0
    this.scenery.clear()
    // 1 is night: a scene is being played. In between it falls or goes
    this.dusk = 0
    this.due = false
    this.stuck = false
    // How far everything that stands still is pushed aside while the next chapter comes in
    this.shift = 0
    this.things = []
    this.bits = []
    this.flags = []
    this.marked = false
    this.lit = 0
    this.shake = 0
    this.todo = []
    this.wait = this.alone ? 1 : 4
    this.idle = 0
    this.hand = null
    this.him = { x: this.home, y: 0, vx: 0, vy: 0, side: 1, does: 'walk', since: 0, stride: 0, turn: 0, spin: 0, swing: 0, sway: 0, pace: 0 }
    // Whoever runs along, and what flutters behind
    this.friends = null
    this.dog = null
    this.cape = null
    this.car = null
    this.story = null
  }
  // Somebody else goes along, or it has grown
  become(figure, level) {
    if (this.story && this.story.figure === figure && this.story.level === level) return
    if (this.figure === figure && this.level === level) return
    this.story = null
    const other = this.figure !== figure
    if (other) this.due = false
    this.figure = figure
    this.level = level
    this.friends = this.dog = this.cape = this.car = null
    if (other || !['walk', 'held', 'fly', 'sit', 'rise', 'plant', 'cheer', 'rest', 'hop'].includes(this.him.does)) {
      this.hand = null
      this.him.y = 0
      this.do('walk')
    }
  }

  size(wide, high) {
    if (wide === this.wide && high === this.high) return
    this.wide = wide
    this.high = high
    if (this.him.does === 'walk') this.him.x = this.home
  }

  // Where a place in the chapter is, 0 at the first gate and 1 at the second
  at(share) {
    return MARGIN + share * (this.wide - 26)
  }
  get home() {
    return this.at(this.share)
  }
  get target() {
    return this.home + this.shift
  }
  get asleep() {
    return this.him.does === 'rest' && this.idle > 24
  }
  // The row on the screen for a height above the ground
  row(y) {
    return this.high - 1 - Math.round(y)
  }
  // How fast up to get this high
  jump(high) {
    return Math.sqrt(2 * FALL * Math.max(1, high))
  }

  // ---------- what happens in the book
  // flags: where the bookmarks are, { id, share }
  mark(flags) {
    const before = new Map(this.flags.map((flag) => [flag.id, flag]))
    const first = !this.marked
    this.marked = true
    this.flags = flags.map((flag) => {
      const known = before.get(flag.id)
      if (known) return Object.assign(known, flag)
      // One you have just made: he puts it into the ground
      const near = Math.abs(this.at(flag.share) - this.home) < 2.5
      const made = { ...flag, up: !first && near ? 0 : flag.share <= this.share ? 1 : 0, planted: first || !near }
      if (!first && near) this.todo.push({ does: 'plant', flag: made })
      return made
    })
    this.todo = this.todo.filter(({ flag }) => !flag || this.flags.includes(flag))
  }
  // The place in the chapter. heard: it came there by listening, not by a jump
  move(share, heard) {
    const before = this.share
    this.share = between(0, share, 1)
    this.flags.forEach((flag) => {
      if (flag.up || flag.share > this.share) return (flag.up = flag.share > this.share ? 0 : flag.up)
      if (heard && flag.share > before && !this.calm) this.todo.some((one) => one.flag === flag) || this.todo.push({ does: 'plant', flag })
      else if (!this.todo.some((one) => one.flag === flag)) flag.up = 1
    })
  }
  // Another chapter. how: heard (he has reached the gate), ahead or back
  chapter(how) {
    this.todo = []
    this.things = []
    this.marked = false
    if (this.calm) return
    // The book goes on, but the scene is played to the end
    if (this.story) return
    this.shift = (how === 'back' ? -1 : 1) * (this.wide - 26)
    this.lit = how === 'heard' ? 1.6 : 0.4
    if (how === 'heard') this.do('cheer')
  }
  // The next chapter while the way is the whole book: the gate that came along has reached him
  reach() {
    const gate = this.things.find((thing) => thing.kind === 'gate')
    if (gate) gate.lit = true
    this.lit = 1.6
    this.until = null
    if (!this.calm && this.him.does === 'walk') this.do('cheer')
  }
  cheer() {
    this.todo.push({ does: 'cheer' })
  }
  // It has reached a new level since you last looked. You should see how it happened, see stories.js
  evolve() {
    this.due = this.level > 1 && !this.calm
    return this.due
  }
  begin() {
    const { figure, level, him } = this
    this.due = false
    this.hand = null
    this.things = []
    this.friends = this.dog = this.cape = this.car = null
    // There has to be room for it on both sides
    Object.assign(him, { x: between(36, this.home, this.wide - 52), y: 0, vx: 0, vy: 0, side: 1, turn: 0, spin: 0, tall: 0, parts: null })
    this.level = level - 1
    // Everybody has a landscape for it
    this.stage = new Scenery(this.random)
    this.story = { figure, level, props: [], pose: 'walk', since: 0, time: 0 }
    this.story.play = (figure.stories?.[level] || change)(tell(this, this.story))
    this.story.play.next()
    this.do('story')
  }
  _story(dt) {
    const { story } = this
    story.since += dt
    story.time += dt
    story.props.forEach((one) => {
      if (one.vx) one.x += one.vx * dt
      if (one.vy) one.y += one.vy * dt
      if (one.until) one.until -= dt
    })
    story.props = story.props.filter((one) => one.until === undefined || one.until > 0)
    // None of them takes this long
    if (!story.play.next(dt).done && story.time < 20) return
    this.level = story.level
    this.story = null
    this.him.y = 0
    this.shine()
    this.do('cheer')
  }

  // ---------- your finger
  // lift: how far above the finger he hangs, so that you can see him
  grab(x, y, lift = 0) {
    const { him } = this
    // Not in the middle of its big moment
    if (this.story) return
    this.hand = { x, y: Math.max(18, y + lift), vx: 0, vy: 0, before: null }
    this.idle = 0
    Object.assign(him, { swing: 0, sway: 0, vx: 0, vy: 0, turn: 0, spin: 0 })
    this.do('held')
  }
  // seconds: since the last time
  drag(x, y, lift, seconds) {
    const { hand } = this
    if (!hand) return
    const to = { x: between(3, x, this.wide - 3), y: between(18, y + lift, this.high + 24) }
    if (seconds > 0) {
      const mix = Math.min(1, seconds * 18)
      hand.vx += ((to.x - hand.x) / seconds - hand.vx) * mix
      hand.vy += ((to.y - hand.y) / seconds - hand.vy) * mix
    }
    Object.assign(hand, to)
  }
  drop() {
    const { him, hand } = this
    if (!hand) return
    this.hand = null
    him.vx = between(-190, hand.vx, 190)
    him.vy = between(-160, hand.vy, this.figure.fall?.(this).up ?? 150)
    him.turn = 0
    him.spin = Math.abs(him.vx) > 45 ? -Math.sign(him.vx) * between(4, Math.abs(him.vx) / 14, 13) : 0
    this.do('fly')
  }

  // ---------- time goes by
  do(what) {
    this.him.does = what
    this.him.since = 0
  }
  // The ground, or the top of what stands there
  floor(x) {
    let top = 0
    this.things.forEach((thing) => {
      if (thing.rolls || thing.through || x < thing.x - 1 || x > thing.x + thing.wide + 1) return
      const from = x - thing.x
      if (thing.flat) top = Math.max(top, 2)
      else if (thing.kind === 'crates') top = Math.max(top, from < 13 ? 13 : 26)
      else if (thing.kind === 'books') top = Math.max(top, from < 3 || from > 22 ? 4 : from < 7 || from > 19 ? 8 : 12)
      else top = Math.max(top, thing.high)
    })
    return top
  }
  // Tests send things by name
  send(kind) {
    this.things.push({ kind, x: this.wide + 4, y: 0, vy: 0, turn: 0, ...THINGS[kind] })
  }
  dust(x, y, many, wild = 14) {
    for (let i = 0; i < many; i++) this.bits.push({ kind: 'dust', x: x + (this.random() - 0.5) * 8, y: y + this.random() * 2, vx: (this.random() - 0.5) * wild * 2, vy: this.random() * wild, life: 0.35 + this.random() * 0.3 })
  }
  // kind: star, splinter, feather, spark, fire, smoke
  burst(kind, x, y, many, wild = 60, up = 40, life = 0.8) {
    for (let i = 0; i < many; i++) this.bits.push({ kind, x: x + (this.random() - 0.5) * 8, y: y + (this.random() - 0.3) * 8, vx: (this.random() - 0.5) * wild, vy: up * (0.4 + this.random()), life: life * (0.7 + this.random() * 0.6), falls: ['star', 'splinter'].includes(kind) })
  }
  shine() {
    this.burst('star', this.him.x, this.him.y + 9, 14, 90, 62, 1.2)
  }
  glitter(dt) {
    if (this.roll > 4 && this.random() < dt * 5) this.bits.push({ kind: 'spark', x: this.him.x - this.him.side * 6, y: this.him.y + this.random() * 14, vx: -this.him.side * 6, vy: 3, life: 0.7 })
  }
  gone(thing) {
    this.things = this.things.filter((one) => one !== thing)
  }
  smash(thing) {
    this.gone(thing)
    for (let i = 0; i < 16; i++) this.bits.push({ kind: i % 4 ? 'splinter' : 'star', x: thing.x + this.random() * thing.wide, y: this.random() * thing.high, vx: (this.random() - 0.3) * 80, vy: 30 + this.random() * 60, life: 0.9 + this.random() * 0.5, falls: true })
  }

  // The ground goes by, and with it everything that belongs to it
  pass(push) {
    this.way += push
    this.bits.forEach((bit) => (bit.x -= push))
    if (this.story) this.stage.roll(push, this.wide, this.figure.home)
    else this.scenery.roll(push, this.wide, this.alone && !this.open ? this.figure.home : this.land)
  }

  step(seconds) {
    const dt = Math.min(0.05, seconds)
    // Not while a window is in front: you should see it
    if (this.due && !this.covered && this.him.does !== 'held') this.begin()
    const { him, figure } = this
    him.since += dt
    this.clock += dt
    this.dusk = between(0, this.dusk + (this.story ? 2.4 : -2) * dt, 1)
    const slow = ['plant', 'cheer', 'story'].includes(him.does)
    const want = this.playing && !this.calm && !slow && him.x > 5 ? 11 * between(0.8, this.speed, 2) : 0
    this.roll += (want - this.roll) * Math.min(1, dt * 8)
    this.lit = Math.max(0, this.lit - dt)
    this.shake = Math.max(0, this.shake - dt)

    // The next chapter comes in, and takes along what stands on the ground
    let push = (this.roll + this.rush) * dt
    this.rush = 0
    if (this.shift) {
      const step = Math.sign(this.shift) * Math.min(Math.abs(this.shift), (this.wide - 26) * dt * (him.does === 'cheer' && him.since < 0.7 ? 0 : 0.85))
      this.shift -= step
      push += step
      if (['cheer', 'sit', 'rise'].includes(him.does)) him.x -= step
    }
    this.pass(push)
    this.moveThings(dt, push)
    this.bits = this.bits.filter((bit) => {
      bit.life -= dt
      bit.x += bit.vx * dt
      bit.y += bit.vy * dt
      if (bit.hits && bit.y < bit.hits.high && Math.abs(bit.x - bit.hits.x - bit.hits.wide / 2) < bit.hits.wide / 2 + (bit.near || 99) && this.things.includes(bit.hits)) {
        this.smash(bit.hits)
        return false
      }
      if (bit.falls) bit.vy -= FALL * 0.8 * dt
      else if (bit.kind === 'feather') Object.assign(bit, { vx: bit.vx * (1 - dt * 3) + Math.sin(bit.life * 9) * 1.4, vy: Math.max(-14, bit.vy - 60 * dt) })
      return bit.life > 0 && bit.y > -2
    })

    this.bringGate(dt)
    const own = figure.states?.[him.does]
    if (own) own(this, dt)
    else this[`_${him.does}`](dt)
    // Whatever happens, he stays in the picture
    him.x = between(4, him.x, this.wide - 4)
    this.sendNext(dt)
    if (!this.story?.still) figure.along?.(this, dt)
  }

  moveThings(dt, push) {
    const { him } = this
    this.things.forEach((thing) => {
      thing.x -= push + (thing.rolls || 0) * dt - (thing.flees || 0) * dt
      if (thing.lifts) {
        thing.lifts += dt * 14
        thing.y += thing.lifts * dt
      }
      if (!thing.rolls) return
      thing.turn -= ((thing.rolls + this.roll) * dt) / 6
      // Whoever is busy is jumped over by the barrel
      if (!thing.vy && !thing.y && !WALKING.includes(him.does) && thing.x - him.x < 9 && thing.x > him.x) thing.vy = 88
      thing.vy = thing.y > 0 || thing.vy > 0 ? thing.vy - FALL * dt : 0
      thing.y = Math.max(0, thing.y + thing.vy * dt)
    })
    this.things = this.things.filter((thing) => thing.x + thing.wide > -8 && thing.y < this.high + 20 && !(thing.flees && thing.x > this.wide + 6))
  }

  // until: seconds to the next chapter. Its gate stands where he will be by then
  bringGate(dt) {
    if (!this.playing || this.calm || this.until === null || this.until === undefined) return
    this.until -= dt
    const x = this.target + Math.max(0, this.until) * this.roll - 10
    let gate = this.things.find((thing) => thing.kind === 'gate' && !thing.lit)
    if (!gate && this.until > 0 && x < this.wide + 2 && this.roll > 5 && !this.things.length) {
      this.send('gate')
      gate = this.things[this.things.length - 1]
    }
    if (gate) gate.x = x
  }
  sendNext(dt) {
    if (!this.playing || this.calm || this.shift || this.things.length || this.todo.length || this.him.does !== 'walk' || Math.abs(this.him.x - this.target) > 3) return
    this.wait -= dt
    if (this.wait > 0) return
    this.wait = this.alone ? 1.5 : 9 + this.random() * 13
    const kinds = ['crate', 'barrel', 'books', 'crate', 'barrel', ...(this.high > 44 ? ['crates'] : [])]
    this.send(kinds[Math.floor(this.random() * kinds.length)])
  }

  // To his place, over whatever is there
  _walk(dt) {
    const { him, target, figure } = this
    const gap = target - him.x
    const near = Math.abs(gap) < 0.8
    // Not while a window is in front: you should see it
    if (near && this.todo.length && !this.covered) return this.start(this.todo.shift())
    // Ahead of it he turns round and walks back. Only a step or two are not worth it: he waits until the ground has brought him
    // back. A vehicle always does that, and when the book stands still it rolls back, if nothing is behind it
    const rolls = this.roll > 4
    const waits = !near && gap < 0 && (figure.brakes?.(this) || (rolls && gap > -6))
    this.stuck = !!waits && !rolls && this.things.some((one) => !one.rolls && !one.through && one.x < him.x && one.x + one.wide > target - 20)
    if (!this.playing && (near || this.stuck)) this.idle += dt
    else this.idle = 0
    if (this.idle > 6) return this.do('rest')

    // How fast over the ground. The ground itself rolls the other way
    const hurry = figure.hurry?.(this) || 1
    const pace = near ? this.roll + gap / Math.max(dt, 0.001) : Math.sign(gap) * between(15 * hurry, Math.abs(gap) * 1.5, 75) + (gap > 0 ? this.roll : this.roll * 0.4)
    const back = rolls ? this.roll : this.stuck ? 0 : 9
    const to = near ? target : waits ? Math.max(target, him.x - back * dt) : gap > 0 ? Math.min(target, him.x + (pace - this.roll) * dt) : Math.max(target, him.x + (pace - this.roll) * dt)
    const side = waits ? 1 : near ? (this.playing || this.roll > 1 ? 1 : him.side) : Math.sign(gap)
    him.side = side
    him.pace = near ? this.roll : waits ? 0 : Math.abs(pace)
    him.stride += ((waits && !rolls ? -back : him.pace) * dt) / 6.5

    const barrel = this.things.find((thing) => thing.rolls && !thing.through && thing.x > him.x - 4 && !thing.y)
    if (barrel && him.y < 1) {
      const until = (barrel.x - him.x - 5) / (barrel.rolls + this.roll)
      if (barrel.trips === undefined) barrel.trips = this.level <= (figure.clumsy || 0) && this.random() < 0.4
      if (until < 1.4) figure.barrel?.(this, barrel, until)
      if (him.does !== 'walk') return
    }
    if (figure.solid === false) {
      him.x = to
      him.y = Math.max(0, him.y - 30 * dt)
      const thing = this.things.find((one) => !one.rolls && !one.through && one.x - him.x < (figure.notices?.(this) || 22) && one.x + one.wide > him.x)
      if (thing) figure.meet(this, side, thing.high, thing)
      return
    }
    const now = this.floor(him.x)
    const ahead = this.floor(to + side * 4)
    if (ahead - him.y > 5 && !waits) return this.meet(side, ahead)
    him.x = to
    // Small steps up and down, and off the edge of a big one
    if (now - him.y > 0) him.y = Math.min(now, him.y + 42 * dt)
    else if (him.y - now > 5.5) return figure.edge ? figure.edge(this, side, now) : this.hop(18)
    else him.y = Math.max(now, him.y - 48 * dt)
    // Some see it coming
    if (figure.sees && him.y < 1 && side > 0) {
      const thing = this.things.find((one) => !one.rolls && !one.through && !one.flat && one.x > him.x && one.x - him.x < figure.sees(this))
      if (thing) figure.meet(this, side, this.floor(thing.x + 1), thing)
    }
  }
  // Something high is in the way
  meet(side, top) {
    const { him } = this
    const thing = this.things.find((one) => !one.rolls && !one.through && (side > 0 ? one.x + one.wide > him.x : one.x < him.x) && this.floor(him.x + side * 5) > him.y + 4)
    if (thing) this.figure.meet(this, side, top, thing)
  }
  // ahead: how fast over the ground, or nothing: then he only gets back over his place
  hop(up, ahead = 0) {
    Object.assign(this.him, { vy: up, ahead })
    this.do('hop')
  }
  // Ahead over the ground. Up to his place he moves by himself, and from there on the ground goes by faster below him
  go(speed, dt) {
    const { him } = this
    const more = (speed - this.roll) * dt
    const own = Math.min(more, Math.max(0, this.target - him.x))
    him.x = Math.max(4, him.x + own)
    this.rush = dt ? Math.max(0, more - own) / dt : 0
  }
  knock() {
    Object.assign(this.him, { vx: -16, vy: 46, turn: 0, spin: 9 })
    this.do('fly')
  }
  _hop(dt) {
    const { him } = this
    him.vy = Math.max(-(this.figure.glides?.(this) || Infinity), him.vy - FALL * dt)
    const free = this.floor(him.x + him.side * 4) - him.y < 3
    if (him.ahead && him.side > 0) this.go(free ? him.ahead : 0, dt)
    else if (free) him.x = between(3, him.x + (him.ahead ? -him.ahead - this.roll : between(-20, (this.target - him.x) * 2, 20)) * dt, this.wide - 3)
    him.y += him.vy * dt
    const floor = this.floor(him.x)
    if (him.vy > 0 || him.y > floor) return
    him.y = floor
    this.dust(him.x, floor, 2, 8)
    if (!this.figure.lands?.(this)) this.do('walk')
  }
  _fly(dt) {
    const { him, figure } = this
    const { pull = 1, most = Infinity, bounce = 0.34, from = 105, drag = 0 } = figure.fall?.(this) || {}
    him.vy = Math.max(-most, him.vy - FALL * pull * dt)
    him.vx *= 1 - Math.min(1, drag * dt)
    him.turn += him.spin * dt
    him.x += him.vx * dt
    him.y += him.vy * dt
    if ((him.x < 5 && him.vx < 0) || (him.x > this.wide - 5 && him.vx > 0)) {
      him.vx *= -0.55
      him.spin *= -0.6
      this.bits.push({ kind: 'star', x: him.x < 9 ? 4 : this.wide - 4, y: him.y + 8, vx: 0, vy: 6, life: 0.4 })
    }
    him.x = between(4, him.x, this.wide - 4)
    const floor = this.floor(him.x)
    if (him.vy > 0 || him.y > floor) return
    him.y = floor
    if (him.vy < -from) {
      him.vy *= -bounce
      him.vx *= 0.6
      return this.dust(him.x, floor, 4)
    }
    this.dust(him.x, floor, 7)
    Object.assign(him, { vx: 0, vy: 0, turn: 0, spin: 0 })
    this.do('sit')
  }
  // Hangs from your finger like a pendulum
  _held(dt) {
    const { him, hand } = this
    if (!hand) return this.do('fly')
    const pull = hand.before === null ? 0 : between(-900, (hand.vx - hand.before) / dt, 900)
    hand.before = hand.vx
    hand.vx *= 1 - Math.min(1, dt * 7)
    hand.vy *= 1 - Math.min(1, dt * 7)
    for (let i = 0; i < 4; i++) {
      him.sway += (-(FALL / 9) * Math.sin(him.swing) - (pull / 9) * Math.cos(him.swing) - him.sway * 1.7) * (dt / 4)
      him.swing = between(-1.15, him.swing + him.sway * (dt / 4), 1.15)
    }
    if (Math.abs(him.swing) >= 1.15) him.sway *= -0.4
    him.x = hand.x
    him.y = Math.max(0, hand.y - this.figure.high(this.level))
    if (Math.abs(hand.vx) > 12) him.side = Math.sign(hand.vx)
  }
  // Over all of it in one go. spare: how high above it, room: how far behind it he may come down
  over(thing, spare = 5, room = 4) {
    const { him, figure } = this
    const high = thing.high - him.y
    const up = this.jump(high + spare)
    const slow = figure.glides?.(this)
    // So long he is higher than it
    const from = (up - Math.sqrt(Math.max(0, up * up - 2 * FALL * (high - 3)))) / FALL
    const to = up / FALL + (slow ? spare / slow : Math.sqrt((2 * spare) / FALL))
    const far = him.side > 0 ? thing.x + thing.wide + room - him.x - this.roll * from : him.x - thing.x + room
    this.hop(up, Math.max(this.roll + 2, far / (to - from)))
  }
  rides(dt) {
    const { him } = this
    him.x = Math.max(4, him.x - this.roll * dt)
    const floor = this.floor(him.x)
    if (him.y > floor + 1) return this.figure.solid === false ? null : this.hop(4)
    him.y = Math.max(him.y, Math.min(floor, him.y + 1))
  }
  _sit(dt) {
    this.rides(dt)
    if (this.him.does === 'sit' && this.him.since > (this.figure.sits || 1.5)) this.do('rise')
  }
  _rise(dt) {
    this.rides(dt)
    if (this.him.does === 'rise' && this.him.since > (this.figure.rises || 0.35)) this.do('walk')
  }
  start({ does, flag }) {
    if (flag) {
      this.planting = flag
      this.him.side = 1
    }
    this.do(does)
  }
  _plant(dt) {
    const { him, planting } = this
    if (him.since > 0.45 && planting && planting.up < 1) {
      if (!planting.up) this.dust(this.at(planting.share) + 5, 0, 4, 8)
      planting.up = Math.min(1, planting.up + dt * 3)
    }
    if (him.since < 1.25) return
    this.planting = null
    this.do('walk')
  }
  _cheer() {
    // Until the next chapter is all there
    if (this.him.since > 1.5 && !this.shift) this.do('walk')
  }
  _rest(dt) {
    this.idle += dt
    if (this.playing || (Math.abs(this.target - this.him.x) > 1 && !this.stuck)) {
      this.idle = 0
      this.do('rise')
    }
  }

  // Where a cape or a scarf is tied
  get neck() {
    const { him, hand } = this
    if (this.figure.neck) return this.figure.neck(this)
    if (him.does === 'held' && hand) return { x: hand.x - him.side * 2 + Math.sin(him.swing) * 8, y: hand.y - Math.cos(him.swing) * 8 }
    return { x: him.x - him.side * 2, y: him.y + (['sit', 'rest', 'rise'].includes(him.does) ? 8 : 9) }
  }

  // How often it is worth drawing: 60 times a second for what you hold or throw, 24 when something goes on, else 12
  get tempo() {
    const { does } = this.him
    if (does === 'held' || does === 'fly' || does === 'story' || this.shift || this.dusk) return 60
    if (does === 'rest') return 6
    if (this.things.length || this.bits.length || does !== 'walk' || Math.abs(this.him.x - this.target) > 1) return 24
    return this.roll > 1 || this.playing ? 12 : 6
  }
}
