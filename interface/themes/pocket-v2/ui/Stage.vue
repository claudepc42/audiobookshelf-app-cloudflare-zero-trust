<template>
  <!-- The little world of the big player, see world/world.js. It only plays along: nothing in here moves your place in the book -->
  <div class="p2-world" aria-hidden="true">
    <canvas ref="picture" class="p2-world-picture" />
    <!-- He can be picked up. Everywhere else a finger scrolls as usual -->
    <span ref="hold" class="p2-world-hold" @pointerdown="take" @pointermove="drag" @pointerup="drop" @pointercancel="drop" />
  </div>
</template>

<script>
import { paint } from '../world/paint'
import { grid, GROUND } from '../world/pen'
import { figureOf } from '../world/who'
import { World } from '../world/world'
import { inks } from './inks'
import { windows } from './windows'

// A dot is about 3 points, but always a whole number of the phone's own pixels
const SHARP = window.devicePixelRatio || 1
const DOT = Math.max(1, Math.round(3 * SHARP)) / SHARP
// Between two reports of the player lies about a second. More than this was a jump
const JUMP = 7

export default {
  name: 'PxStage',
  props: {
    figure: { type: Number, default: 1 },
    level: { type: Number, default: 1 },
    // How far it is to the next level, 0 to 1
    far: { type: Number, default: 0 },
    playing: Boolean,
    speed: { type: Number, default: 1 },
    // What the way from one gate to the other stands for: { book, start, end, position }, in seconds
    way: { type: Object, default: () => ({ book: '', start: 0, end: 1, position: 0.4 }) },
    // Where the next chapter begins, when the way is the whole book
    next: { type: Number, default: null },
    marks: { type: Array, default: () => [] },
    // Which landscape he walks through, see world/lands.js. open: with its sky and its hills, not in front of a cover
    land: { type: Number, default: 0 },
    open: Boolean,
    // Only him, to look at: without gates, and something is always coming
    alone: Boolean,
    // Only its shadow is shown
    secret: Boolean
  },
  computed: {
    covered() {
      return !this.alone && windows.open.length > 0
    },
    flags() {
      const { start, end } = this.way
      return this.marks.filter(({ time }) => time >= start && time < end).map(({ id, time }) => ({ id, share: (time - start) / (end - start) }))
    }
  },
  watch: {
    way(now, before) {
      this.follow(now, before)
    },
    flags() {
      this.world.mark(this.flags)
    },
    playing: 'tell',
    speed: 'tell',
    level: 'tell',
    figure: 'tell',
    far: 'tell',
    land: 'tell',
    open: 'tell',
    secret: 'tell',
    covered: 'tell'
  },
  created() {
    // On purpose not something Vue watches: it changes 60 times a second
    this.world = new World()
    this.world.alone = this.alone
    this.world.calm = !this.alone && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    this.tell()
  },
  mounted() {
    this.eye = new ResizeObserver(this.measure)
    this.eye.observe(this.$el)
    this.measure()
    this.begin()
    this.last = performance.now()
    this.frame = requestAnimationFrame(this.tick)
  },
  destroyed() {
    this.eye?.disconnect()
    cancelAnimationFrame(this.frame)
  },
  methods: {
    tell() {
      Object.assign(this.world, { playing: this.playing, speed: this.speed, far: this.far, land: this.land, open: this.open, secret: this.secret, covered: this.covered })
      this.world.become(figureOf(this.figure), this.level)
    },
    shareOf({ start, end, position }) {
      return end > start ? (position - start) / (end - start) : 0
    },
    begin() {
      const { world } = this
      world.share = Math.max(0, Math.min(1, this.shareOf(this.way)))
      world.clear()
      world.mark(this.flags)
      this.before = this.next
    },
    // What happened in the book, and what that means down here
    follow(now, before) {
      const { world } = this
      if (now.book !== before.book) return this.begin()
      const went = now.position - before.position
      const heard = went >= 0 && went < JUMP
      const share = this.shareOf(now)
      world.until = this.next === null ? null : (this.next - now.position) / this.speed
      // A chapter has ended somewhere on the way through the whole book
      const passed = this.next !== null && this.before !== null && this.next > this.before
      this.before = this.next
      if (now.start === before.start && now.end === before.end) {
        world.move(share, heard)
        if (passed && heard) this.checkpoint()
        return
      }
      world.share = share
      // Only another bar was picked, or the next chapter has begun
      if (went) this.pass(heard && now.start > before.start ? 'heard' : now.start > before.start ? 'ahead' : 'back')
      world.marked = false
      world.mark(this.flags)
    },
    pass(how) {
      this.world.chapter(how)
      if (how === 'heard') this.$emit('checkpoint')
    },
    // Used from outside
    checkpoint() {
      this.world.reach()
      this.$emit('checkpoint')
    },
    // How it got to its new level, played as a little scene
    evolve() {
      if (!this.world.evolve()) this.$emit('grown')
    },
    cheer(times = 1) {
      for (let i = 0; i < times; i++) this.world.cheer()
      this.world.shine()
    },

    // ---------- to see
    measure() {
      const { picture } = this.$refs
      const wide = Math.ceil(this.$el.clientWidth / DOT) || 120
      const high = Math.max(GROUND + 20, Math.ceil(this.$el.clientHeight / DOT) || 56)
      if (this.grid?.wide === wide && this.grid.high === high) return
      this.world.size(wide, high - GROUND)
      this.grid = grid(wide, high)
      picture.width = wide
      picture.height = high
      picture.style.width = `${wide * DOT}px`
      picture.style.height = `${high * DOT}px`
      this.pen = picture.getContext('2d')
      this.image = this.pen.createImageData(wide, high)
      this.inks = inks(this.$el)
    },
    tick(now) {
      this.frame = requestAnimationFrame(this.tick)
      const { world } = this
      const since = now - this.last
      if (since < 1000 / world.tempo - 3) return
      this.last = now
      const played = !!world.story
      // In small steps, so it is the same however often it is drawn
      for (let left = Math.min(0.25, since / 1000); left > 0.0005; left -= 1 / 60) world.step(Math.min(left, 1 / 60))
      if (played && !world.story) this.$emit('grown')
      this.draw(now / 1000)
    },
    draw(time) {
      const { world, grid: to, image, inks: tones, pen } = this
      paint(world, to, time)
      const out = new Uint32Array(image.data.buffer)
      for (let i = 0; i < to.dots.length; i++) out[i] = tones[to.dots[i]]
      pen.putImageData(image, 0, 0)
      const { x, y, does } = world.him
      if (does !== 'held') this.$refs.hold.style.transform = `translate(${(x - 12) * DOT}px, ${-(y + GROUND - 6) * DOT}px)`
    },

    // ---------- to touch
    place(event) {
      const { left, bottom } = this.$refs.picture.getBoundingClientRect()
      return { x: (event.clientX - left) / DOT, y: (bottom - event.clientY) / DOT - GROUND }
    },
    take(event) {
      if (this.world.him.does === 'held') return
      this.$refs.hold.setPointerCapture?.(event.pointerId)
      // Above the finger, or you would not see him
      this.lift = event.pointerType === 'mouse' ? 5 : 19
      this.when = event.timeStamp
      const { x, y } = this.place(event)
      this.world.grab(x, y, this.lift)
    },
    drag(event) {
      if (this.world.him.does !== 'held') return
      const { x, y } = this.place(event)
      this.world.drag(x, y, this.lift, (event.timeStamp - this.when) / 1000)
      this.when = event.timeStamp
    },
    drop() {
      this.world.drop()
    }
  }
}
</script>
