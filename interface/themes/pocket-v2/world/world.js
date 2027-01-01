import { between } from './pen'
import { Scenery } from './lands'
import { change, tell } from './stories'
import { BOOKS } from './things'
import { figureOf } from './who'

/* The little world of the big player, without anything to see: who is where and does what. paint.js draws it.

   It only ever plays along. Nothing in here can move the place in your book.

   Everything is counted in dots and seconds. x goes to the right, y upwards from the ground. While the book plays, the ground
   rolls to the left with everything on it, and he walks to stay at his place: that is how far you are in the chapter.

   The gate between two chapters and the flag of a bookmark stand on the ground as well. They come along when you get there, and
   roll away again. Whatever takes him away from his place, a box, a barrel, your finger, a new level or a new chapter: he walks
   on and gets back to it little by little, everybody at a pace of their own.

   Who he is, see who/index.js. Everybody walks, can be picked up and thrown, plants flags, cheers and falls asleep. How they
   get past what stands in the way, and how they come down again, is up to each of them. */

const FALL = 190
const MARGIN = 11
// How fast the ground rolls when you listen at normal speed
const GOES = 11
// How far in front of him he puts a flag
const REACH = 5
const THINGS = {
  crate: { wide: 13, high: 13 },
  crates: { wide: 26, high: 26 },
  books: { wide: BOOKS[8].length, high: BOOKS.length },
  barrel: { wide: 12, high: 12, rolls: 17 },
  // Between two chapters. He walks through below
  gate: { wide: 20, high: 27, through: true }
}
const HALF = THINGS.gate.wide / 2
// time: where in the book it stands, lit: he has walked through it
const gate = (time, x, lit) => ({ kind: 'gate', id: `gate ${time}`, ...THINGS.gate, x, y: 0, vy: 0, turn: 0, time, lit })
const WALKING = ['walk', 'hop', 'held', 'fly', 'flutter', 'hover', 'flip', 'spring']

export class World {
  constructor({ random = Math.random } = {}) {
    this.random = random
    this.FALL = FALL
    this.wide = 120
    this.high = 48
    this.figure = figureOf(1)
    this.level = 1
    // The level it is about to reach, when you haven't seen yet how
    this.due = 0
    // Which landscape, see lands.js. open: with its sky and its hills, not in front of a cover
    this.land = 0
    this.open = false
    this.scenery = new Scenery(random)
    // How far it is to the next level, 0 to 1
    this.far = 0
    // The chapter, and where you are: seconds in the book. share: how much of the chapter that is, 0 to 1
    this.from = 0
    this.until = 1
    this.now = 0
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
    // How far it still has to go because you have jumped in the book
    this.dash = 0
    this.way = 0
    this.clock = 0
    this.scenery.clear()
    // 1 is night: a scene is being played. In between it falls or goes
    this.dusk = 0
    this.centring = false
    this.stage = null
    this.stuck = false
    this.things = []
    this.bits = []
    // Where your bookmarks are, { id, time }, and the flags that stand in the picture
    this.places = []
    this.flags = []
    this.planting = null
    this.marked = false
    this.lit = 0
    // He has just walked through a gate. The stage says so and sets it back
    this.reached = false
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
    if (this.story) this.level = this.story.level
    this.story = null
  }
  // Somebody else goes along, or it has grown
  become(figure, level) {
    // What it is now, or will be as soon as you have seen how it happened
    if (this.figure === figure && (this.story?.level || this.due || this.level) === level) return
    this.story = null
    this.due = 0
    const other = this.figure !== figure
    this.figure = figure
    this.wear(level)
    if (other || !['walk', 'held', 'fly', 'sit', 'rise', 'plant', 'cheer', 'rest', 'hop'].includes(this.him.does)) {
      this.hand = null
      this.him.y = 0
      this.do('walk')
    }
  }

  // Whoever runs along and whatever flutters behind belongs to the level
  wear(level) {
    this.level = level
    this.friends = this.dog = this.cape = this.car = null
  }

  size(wide, high) {
    if (wide === this.wide && high === this.high) return
    this.wide = wide
    this.high = high
    if (this.him.does === 'walk') this.him.x = this.home
    if (this.marked) this.arrive()
  }

  // Where he walks at this place in the chapter, 0 at its beginning and 1 at its end
  at(share) {
    return MARGIN + share * (this.wide - 26)
  }
  get home() {
    return this.at(this.share)
  }
  get target() {
    // At the end of a chapter he walks through the gate first, even when the next one has already begun
    return this.coming && this.coming.time < this.now + 1 ? this.at(1) : this.home
  }
  // Where he stands for the scene of a new level. Most of what happens there comes from the right
  get middle() {
    return Math.round(this.wide * 0.38)
  }
  // The gate he hasn't walked through yet
  get coming() {
    return this.things.find(({ kind, lit, old }) => kind === 'gate' && !lit && !old)
  }
  // How fast the ground rolls while the book plays, and how many dots that are for every second of the book
  get goes() {
    return GOES * between(0.8, this.speed, 2)
  }
  get scale() {
    return this.goes / this.speed
  }
  // How fast he walks when he is ahead of his place, and how fast when he is behind
  get paces() {
    return this.figure.pace(this).map((pace) => (pace * this.goes) / GOES)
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

  // ---------- what happens in the book. place: { start, end, position }, the chapter and where you are in it, in seconds
  stand({ start, end, position }) {
    Object.assign(this, { from: start, until: end, now: position, share: end > start ? between(0, (position - start) / (end - start), 1) : 0 })
  }
  // The first look at a book. bookmarks: { id, time }
  book(place, bookmarks) {
    this.stand(place)
    this.clear()
    this.mark(bookmarks)
    this.arrive()
  }
  // It has gone on because you listen. Whatever stands at the way comes along by itself, see bring()
  hear(place) {
    // Nothing rolls, so there is no gate to walk through
    if (this.calm && place.start > this.from) this.reached = true
    this.stand(place)
  }
  // You have jumped. If there is something to see of that, the ground rushes by until it is there. Otherwise he only goes to his new place
  skip(place) {
    const { now, from, until } = this
    this.stand(place)
    this.todo = []
    // While a scene is played nobody sees it, and afterwards everything is put where it belongs
    if (this.calm || this.story) return
    const all = this.wide + 26
    const far = between(-all, (this.now - now) * this.scale, all)
    const seen = this.arrive(far)
    if (!seen && from === this.from && until === this.until) return
    this.dash = far
    if (Math.abs(far) > all / 2) this.things = this.things.filter(({ kind }) => kind === 'gate')
  }
  mark(bookmarks) {
    const known = this.places.map(({ id }) => id)
    const first = !this.marked
    this.marked = true
    this.places = bookmarks
    const there = (id) => bookmarks.some((one) => one.id === id)
    // One you remove takes its flag along
    this.flags = this.flags.filter(({ id, old }) => old || there(id))
    this.todo = this.todo.filter(({ id }) => id === undefined || there(id))
    // One you have just made: he puts it into the ground
    if (!first) bookmarks.filter(({ id, time }) => !known.includes(id) && Math.abs(time - this.now) < 20).forEach(({ id }) => this.todo.push({ does: 'plant', id }))
  }

  // ---------- what stands at the way: the gates and the flags
  // Where on the ground something is that he gets to at this time
  meets(time) {
    const left = time - this.now
    const { him, goes } = this
    if (left <= 0) return him.x + left * this.scale
    // Until then he is on his way to his place
    const [slow, quick] = this.paces
    const seconds = left / this.speed
    const place = this.at(between(0, (time - this.from) / (this.until - this.from), 1))
    return him.x + between((slow - goes) * seconds, place - him.x, (quick - goes) * seconds) + left * this.scale
  }
  // Puts everything there that belongs into the picture right now. off: the ground still has to roll so far until it is at its
  // place. Gives back whether there is something to see of that
  arrive(off = 0) {
    if (this.alone) return false
    const seen = ({ x, wide = 9 }) => x > -wide && x < this.wide
    // A jump to the next chapter can end a moment before it. That is no gate to cheer at
    const gates = [this.from, this.until].map((time) => gate(time, this.meets(time) - HALF, time < this.now + 1.5))
    const wanted = [...gates, ...this.places.map(({ id, time }) => ({ id, x: this.meets(time) + REACH, up: 1 }))].filter(seen)
    // What stands there already stays if it is still right, or it rolls away. old: it doesn't count any more
    const there = off ? [...this.things.filter(({ kind }) => kind === 'gate'), ...this.flags].filter(seen) : []
    there.forEach((one) => {
      const now = wanted.find(({ id }) => id === one.id)
      Object.assign(one, { old: !now, lit: (now || one).lit })
    })
    const marks = [...there, ...wanted.filter(({ id }) => !there.some((one) => one.id === id)).map((one) => ({ ...one, x: one.x + off }))]
    this.things = [...this.things.filter(({ kind }) => kind !== 'gate'), ...marks.filter(({ kind }) => kind)]
    this.flags = marks.filter(({ kind }) => !kind)
    return marks.length > 0
  }
  // The gate at the end of the chapter, and the flags of bookmarks you come to. They come in from the right, with the ground
  bring() {
    if (this.calm) return this.still()
    if (!this.playing || this.alone || this.story || this.dash) return
    const soon = (time) => time > this.now && (time - this.now) * this.scale < this.wide * 2
    const comes = (list, one) => {
      if (one.x < this.wide - 9 || one.x > this.wide + 3 || list.some(({ id, old }) => id === one.id && !old)) return
      list.push({ ...one, x: Math.max(one.x, this.wide + 2) })
    }
    if (soon(this.until)) comes(this.things, gate(this.until, this.meets(this.until) - HALF, false))
    this.places.forEach(({ id, time }) => soon(time) && comes(this.flags, { id, x: this.meets(time) + REACH, up: 1 }))
  }
  // For those who want less movement nothing comes and goes by itself: it is there while you are there
  still() {
    const here = (time) => Math.abs(time - this.now) < 6
    const gates = [[this.from, 0], [this.until, 1]].filter(([time]) => !this.alone && here(time)).map(([time, share]) => gate(time, this.at(share) - HALF, time <= this.now))
    this.things = [...this.things.filter(({ kind }) => kind !== 'gate'), ...gates]
    this.flags = this.flags.filter(({ id }) => this.places.some((one) => one.id === id && here(one.time)))
  }
  reach(one) {
    one.lit = true
    this.lit = 1.6
    this.reached = true
    if (this.him.does === 'walk') this.do('cheer')
  }
  cheer() {
    this.todo.push({ does: 'cheer' })
  }
  // It has reached a new level since you last looked. You should see how it happened, see stories.js. Until then it is what it was
  evolve() {
    const level = this.story?.level || this.due || this.level
    if (level < 2 || this.calm) return false
    this.due = level
    if (!this.story) this.wear(level - 1)
    return true
  }
  // As soon as he walks and nothing is in front of the picture: you should see it
  get ready() {
    return this.due && !this.covered && !this.dash && this.him.does === 'walk' && this.him.y < 1
  }
  // To the middle first, or half of it would be outside the picture. Everything stops, and the picture moves over while night falls
  centre(dt) {
    const far = this.him.x - this.middle
    this.centring = this.ready && Math.abs(far) > (this.centring ? 0.2 : 6)
    if (!this.centring) return 0
    // Everybody has a landscape for it
    this.stage = this.stage || new Scenery(this.random)
    const push = Math.sign(far) * Math.min(Math.abs(far), Math.max(30, Math.abs(far) * 8) * dt)
    this.stage.roll(push, this.wide, this.figure.home)
    ;[this.him, this.dog, this.car, ...(this.friends || []), ...(this.cape || [])].forEach((one) => one && (one.x -= push))
    return push
  }
  begin() {
    const { figure, due: level, him } = this
    this.due = 0
    this.hand = null
    this.wear(level - 1)
    Object.assign(him, { y: 0, vx: 0, vy: 0, side: 1, turn: 0, spin: 0, tall: 0, parts: null })
    this.stage = this.stage || new Scenery(this.random)
    this.story = { figure, level, props: [], pose: 'walk', since: 0, time: 0 }
    this.story.play = (figure.stories?.[level] || change)(tell(this, this.story))
    this.story.play.next()
    this.do('story')
  }
  _story(dt) {
    const { story } = this
    story.since += dt
    story.time += dt
    // In the dark nobody sees it go
    if (this.dusk === 1) {
      this.things = []
      this.flags = []
    }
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
    // The book has gone on in the meantime. From here he walks back to his place
    this.arrive()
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
    if (this.playing) this.now += dt * this.speed
    const over = this.centre(dt)
    if (this.ready && !this.centring) this.begin()
    const { him, figure } = this
    him.since += dt
    this.clock += dt
    this.dusk = between(0, this.dusk + (this.story || this.centring ? 2.4 : -2) * dt, 1)
    if (!this.dusk) this.stage = null
    const slow = this.centring || ['plant', 'cheer', 'story'].includes(him.does)
    const want = this.playing && !this.calm && !slow && him.x > 5 ? this.goes : 0
    this.roll += (want - this.roll) * Math.min(1, dt * 8)
    this.lit = Math.max(0, this.lit - dt)
    this.shake = Math.max(0, this.shake - dt)

    let push = (this.roll + this.rush) * dt + over
    this.rush = 0
    if (this.dash) {
      const step = Math.sign(this.dash) * Math.min(Math.abs(this.dash), between(40, Math.abs(this.dash) * 4.5, 170) * dt)
      this.dash -= step
      push += step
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

    this.bring()
    const own = figure.states?.[him.does]
    if (own) own(this, dt)
    else this[`_${him.does}`](dt)
    // Whatever happens, he stays in the picture
    him.x = between(4, him.x, this.wide - 4)
    const { coming } = this
    if (coming && !this.calm && !this.story && !this.dash && coming.time < this.now + 0.7 && him.x > coming.x + HALF - 3) this.reach(coming)
    this.sendNext(dt)
    if (!this.story?.still) figure.along?.(this, dt)
  }

  moveThings(dt, push) {
    const { him } = this
    // While the ground rushes by, some of it is still on its way into the picture
    const stays = ({ x, wide = 9 }) => this.dash || (x + wide > -8 && x < this.wide + 30)
    this.flags.forEach((one) => (one.x -= push))
    this.flags = this.flags.filter(stays)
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
    this.things = this.things.filter((thing) => stays(thing) && thing.y < this.high + 20 && !(thing.flees && thing.x > this.wide + 6))
  }

  sendNext(dt) {
    if (!this.playing || this.calm || this.due || this.dash || this.things.length || this.todo.length || this.him.does !== 'walk' || Math.abs(this.him.x - this.target) > 3) return
    // Not at the end of a chapter, and not where a flag is coming
    if (!this.alone && ((this.until - this.now) / this.speed < 16 || this.flags.some(({ x }) => x > this.wide - 30))) return
    this.wait -= dt
    if (this.wait > 0) return
    this.wait = this.alone ? 1.5 : 9 + this.random() * 13
    const kinds = ['crate', 'barrel', 'books', 'crate', 'barrel', ...(this.high > 44 ? ['crates'] : [])]
    this.send(kinds[Math.floor(this.random() * kinds.length)])
  }

  // To his place, over whatever is there
  _walk(dt) {
    const { him, target, figure, roll } = this
    if (this.centring) return (him.pace = 0)
    // Not while a window is in front: you should see it
    if (this.todo.length && !this.covered && !this.dash && him.y < 1) return this.start(this.todo.shift())
    const gap = target - him.x
    const near = Math.abs(gap) < 0.8
    const plays = this.playing && !this.calm
    // When the book stands still and he is ahead of his place, he turns round and walks back. A vehicle rolls back, if nothing is
    // behind it
    const backs = !near && gap < 0 && !plays && !!figure.brakes?.(this)
    this.stuck = backs && this.things.some((one) => !one.rolls && !one.through && one.x < him.x && one.x + one.wide > target - 20)
    if (!this.playing && (near || this.stuck)) this.idle += dt
    else this.idle = 0
    if (this.idle > 6) return this.do('rest')

    // How fast over the ground. The ground itself rolls the other way. While the book plays he never turns round: ahead of his place
    // he goes more slowly than the ground, behind it faster, and close to it he hardly does either
    const [slow, quick] = this.paces
    const far = Math.abs(gap) * 0.9 + 1
    const side = near ? (this.playing || roll > 1 ? 1 : him.side) : plays || backs || gap > 0 ? 1 : -1
    const want = near ? roll : backs ? 0 : plays ? roll + (gap > 0 ? Math.min(far, Math.max(0, quick - roll)) : Math.max(-far, Math.min(0, slow - roll))) : Math.min(quick * 0.8, far * 1.6)
    him.side = side
    him.pace = near || backs ? want : between(him.pace - 45 * dt, want, him.pace + 45 * dt)
    const speed = backs ? -(this.stuck ? 0 : Math.max(9, roll)) : side * him.pace - roll
    let to = near ? target : gap > 0 ? Math.min(target, him.x + speed * dt) : Math.max(target, him.x + speed * dt)
    him.stride += ((backs ? speed : him.pace) * dt) / 6.5
    // You have jumped in the book: the ground rushes by, and he runs along on the spot
    if (this.dash) {
      him.side = Math.sign(this.dash)
      him.pace = 45
      to = him.x
    }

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
    if (ahead - him.y > 5 && !backs) return this.meet(side, ahead)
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
    // Never backwards over the ground while it rolls, or he would come down where he came from
    else if (free) him.x = between(3, him.x + (him.ahead ? -him.ahead - this.roll : between(Math.max(-20, this.roll > 4 ? 4 - this.roll : -20), (this.target - him.x) * 2, 20)) * dt, this.wide - 3)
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
  // id: of the bookmark he plants a flag for
  start({ does, id }) {
    if (id !== undefined) {
      this.planting = { id, x: this.him.x + REACH, up: 0 }
      this.flags = [...this.flags.filter((one) => one.id !== id), this.planting]
      this.him.side = 1
    }
    this.do(does)
  }
  _plant(dt) {
    const { him, planting } = this
    if (him.since > 0.45 && planting && planting.up < 1) {
      if (!planting.up) this.dust(planting.x, 0, 4, 8)
      planting.up = Math.min(1, planting.up + dt * 3)
    }
    if (him.since < 1.25) return
    this.planting = null
    this.do('walk')
  }
  _cheer() {
    if (this.him.since > 1.5) this.do('walk')
  }
  _rest(dt) {
    this.idle += dt
    if (this.playing || (this.due && !this.covered) || (Math.abs(this.target - this.him.x) > 1 && !this.stuck)) {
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
    if (does === 'held' || does === 'fly' || does === 'story' || this.dash || this.dusk) return 60
    if (does === 'rest') return 6
    if (this.things.length || this.flags.length || this.bits.length || does !== 'walk' || Math.abs(this.him.x - this.target) > 1) return 24
    return this.roll > 1 || this.playing ? 12 : 6
  }
}
