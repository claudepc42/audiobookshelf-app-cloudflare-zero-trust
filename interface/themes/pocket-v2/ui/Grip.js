import { memory } from '@/interface/kit'
import { pad } from './pad'
import { swipe } from './swipe'
import { windows } from './windows'

/* The panel in your hand can be pulled down until only the small display is left, and up again. Pull it by the two lines or by
   the small display itself, or tap the lines. When it is up already, a swipe up on the small display goes on to the big player.
   A mixin for what draws the panel. A screen can ask for it to be down (pad.low), such as
   the search, where the room is needed. That isn't remembered, and it goes back to where it was when you leave that screen. */
const KEY = 'pocket-buttons'
// What stays: the lines and the small display
const STAYS = 102
const MEANT = 8
const FOLLOWS = { pointermove: 'gripPull', pointerup: 'gripDrop', pointercancel: 'gripDrop' }
const page = () => document.documentElement

export default {
  // low: where it belongs. still: whether it is there already
  data: () => ({ low: false, still: true, dropped: 0 }),
  computed: {
    // The buttons are out of sight. As long as the panel moves, they move with it
    away() {
      return this.low && this.still
    }
  },
  watch: {
    'pad.low': 'lend',
    away: {
      immediate: true,
      handler(now) {
        pad.away = now
      }
    }
  },
  async created() {
    if ((await memory.get(KEY)) === 'hidden') this.low = true
    if (pad.low) this.lend(true)
    if (this.low) this.settle(false)
  },
  destroyed() {
    cancelAnimationFrame(this.sliding)
    this.follow(false)
    for (const name of ['--p2-drop', '--p2-gone']) page().style.removeProperty(name)
  },
  methods: {
    // A screen asks for it to be down, or is through with it
    lend(yes) {
      if (yes) this.before = this.low
      const low = yes || this.before
      if (this.low === low) return
      this.low = low
      this.settle()
    },
    // How far down it can go. The panel is not equally high on every phone
    room() {
      return Math.max(0, parseFloat(getComputedStyle(page()).getPropertyValue('--p2-pad')) - STAYS) || 0
    },
    put(dropped) {
      const room = this.room()
      this.still = false
      this.dropped = Math.max(0, Math.min(room, dropped))
      page().style.setProperty('--p2-drop', `${this.dropped}px`)
      page().style.setProperty('--p2-gone', room ? this.dropped / room : 0)
    },
    // At rest the style sheet works it out, so it is right on every screen and also before the styles are there
    rest() {
      this.still = true
      this.dropped = this.low ? this.room() : 0
      page().style.setProperty('--p2-drop', this.low ? `max(0px, var(--p2-pad) - ${STAYS}px)` : '0px')
      page().style.setProperty('--p2-gone', this.low ? 1 : 0)
    },
    // Slides to where it belongs
    settle(slowly = true) {
      cancelAnimationFrame(this.sliding)
      const from = this.dropped
      const to = this.low ? this.room() : 0
      if (!slowly || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return this.rest()
      const began = performance.now()
      const slide = (now) => {
        const t = Math.min(1, (now - began) / 190)
        this.put(from + (to - from) * (1 - (1 - t) ** 3))
        if (t < 1) this.sliding = requestAnimationFrame(slide)
        else this.rest()
      }
      this.sliding = requestAnimationFrame(slide)
    },
    show(yes) {
      this.low = !yes
      if (!pad.low) memory.set(KEY, yes ? 'shown' : 'hidden')
      this.settle()
    },
    gripTake(event) {
      clearTimeout(this.over)
      this.moved = false
      if (!event.target.closest('.p2-grip, .p2-strip') || event.target.closest('.p2-alarm, .p2-raised')) return
      cancelAnimationFrame(this.sliding)
      if (this.low) this.dropped = this.room()
      const { clientX: x, clientY: y, timeStamp: when } = event
      // from: where it began, when that was on the small display and the panel was all the way up
      const from = !this.low && !this.dropped && event.target.closest('.p2-strip') && { x, y, when }
      this.grip = { on: event.currentTarget, finger: event.pointerId, y, dropped: this.dropped, last: y, when, pace: 0, from }
      this.follow(true)
    },
    // Everywhere, not only over the panel: a quick mouse is outside of it before it has gone far enough
    follow(yes) {
      for (const [type, what] of Object.entries(FOLLOWS)) window[yes ? 'addEventListener' : 'removeEventListener'](type, this[what])
    },
    gripPull(event) {
      const { grip } = this
      if (event.pointerId !== grip.finger) return
      const went = event.clientY - grip.y
      if (!this.moved) {
        if (Math.abs(went) < MEANT) return
        this.moved = true
        // From here on it is ours, even when it leaves the window
        grip.on.setPointerCapture?.(grip.finger)
      }
      const time = Math.max(1, event.timeStamp - grip.when)
      grip.pace += ((event.clientY - grip.last) / time - grip.pace) * 0.5
      Object.assign(grip, { last: event.clientY, when: event.timeStamp })
      this.put(grip.dropped + went)
    },
    gripDrop(event) {
      const { grip } = this
      if (event.pointerId !== grip.finger) return
      this.follow(false)
      if (!this.moved) return
      // Only the press that belongs to this pull is none
      this.over = setTimeout(() => (this.moved = false), 60)
      if (event.type === 'pointerup' && grip.from && !windows.open.length && swipe(grip.from, { x: event.clientX, y: event.clientY, when: event.timeStamp }) === 'up') pad.up?.()
      // A quick flick counts, otherwise the nearer end
      this.show(Math.abs(grip.pace) > 0.35 ? grip.pace < 0 : this.dropped < this.room() / 2)
    },
    // Pulling is not pressing
    gripPress(event) {
      if (!this.moved) return
      this.moved = false
      event.preventDefault()
      event.stopPropagation()
    }
  }
}
