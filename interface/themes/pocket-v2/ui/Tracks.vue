<template>
  <!-- The tracks of a download. Take one by its three lines and pull it to another place: it lifts off, the others make room, and a
       dashed gap shows where it would go. With a keyboard: the arrow keys, on the three lines -->
  <ol ref="list" class="p2-tracks" :class="{ 'p2-tracks-held': held }">
    <li v-for="(one, i) in tracks" :key="one.id" :data-entry="one.id" class="p2-track" :class="{ 'p2-in-hand': held && held.from === i }" :style="held ? { transform: `translateY(${shift(i)}px)` } : null">
      <button
        v-if="canMove"
        type="button"
        role="slider"
        aria-orientation="vertical"
        class="p2-track-grip"
        :aria-label="`Move ${one.name}`"
        aria-valuemin="1"
        :aria-valuemax="tracks.length"
        :aria-valuenow="i + 1"
        @pointerdown="take($event, i)"
        @pointermove="pull"
        @pointerup="drop"
        @pointercancel="leave"
        @keydown.up.prevent="step(i, -1)"
        @keydown.left.prevent="step(i, -1)"
        @keydown.down.prevent="step(i, 1)"
        @keydown.right.prevent="step(i, 1)"
      >
        <px-icon n="grip" />
      </button>
      <i>{{ i + 1 }}</i>
      <span><b>{{ one.name }}</b><small>{{ $elapsedPretty(one.seconds) }}, {{ one.type }}</small></span>
      <button v-if="canChange" type="button" class="p2-ib" :aria-label="`More about ${one.name}`" @click="$emit('more', one)"><px-icon n="dots" /></button>
    </li>
    <li v-if="held" key="gap" class="p2-gap" :style="{ top: `${gap}px`, height: `${held.high}px` }" aria-hidden="true" />
  </ol>
</template>

<script>
import PxIcon from './Icon.vue'

// Near the edge of the display the page moves along
const EDGE = 56
const PACE = 9
const MEANT = 12

export default {
  name: 'PxTracks',
  components: { PxIcon },
  // tracks: as on the parts list, see local-item-page. Emits `move` with the track and its new place, counted from 1, and `more`
  props: { tracks: { type: Array, required: true }, canChange: Boolean },
  // held: the one that is being pulled: which one it is, where it would go, how high it is, and how far it has been pulled
  data: () => ({ held: null }),
  computed: {
    canMove() {
      return this.canChange && this.tracks.length > 1
    },
    gap() {
      const { from, to, high } = this.held
      const { top, high: other } = this.places[to]
      return to > from ? top + other - high : top
    }
  },
  beforeDestroy() {
    this.leave()
  },
  methods: {
    shift(i) {
      const { from, to, high, by } = this.held
      if (i === from) return by
      if (i > from && i <= to) return -high
      return i < from && i >= to ? high : 0
    },
    take(event, from) {
      if (event.button) return
      const { list } = this.$refs
      event.currentTarget.setPointerCapture?.(event.pointerId)
      // Where each of them is before anything moves
      this.places = this.tracks.map((one, i) => ({ top: list.children[i].offsetTop, high: list.children[i].offsetHeight }))
      this.scroller = list.closest('.p2-scroll, .theme-screen, #content')
      this.at = this.began = event.clientY
      this.grab = event.clientY - list.getBoundingClientRect().top
      this.held = { from, to: from, high: this.places[from].high, by: 0 }
      this.along()
    },
    pull({ clientY }) {
      if (!this.held) return
      this.at = clientY
      this.place()
    },
    place() {
      const { held, places } = this
      const { top, high } = places[held.from]
      const { top: first } = places[0]
      const { top: last } = places[places.length - 1]
      // Counted from the list, not from the display: that one moves along
      held.by = Math.max(first - top - 8, Math.min(last - top + 8, this.at - this.$refs.list.getBoundingClientRect().top - this.grab))
      // The next one makes room as soon as this one covers half of it
      const covered = (one, i) => (i < held.from ? top + held.by < one.top + one.high / 2 : i > held.from && top + high + held.by > one.top + one.high / 2)
      const passed = places.filter(covered).length
      held.to = held.by < 0 ? held.from - passed : held.from + passed
    },
    along() {
      if (!this.held) return
      const { scroller } = this
      if (scroller) {
        const { top, bottom } = scroller.getBoundingClientRect()
        const way = this.at < top + EDGE ? -1 : this.at > bottom - EDGE ? 1 : 0
        // Only when it is pulled that way: many a track is near the edge already when you take it
        if (way * (this.at - this.began) > MEANT) {
          scroller.scrollBy(0, way * PACE)
          this.place()
        }
      }
      this.frame = requestAnimationFrame(() => this.along())
    },
    drop() {
      const { held } = this
      this.leave()
      if (held && held.to !== held.from) this.$emit('move', this.tracks[held.from], held.to + 1)
    },
    leave() {
      cancelAnimationFrame(this.frame)
      this.held = null
    },
    step(from, way) {
      if (this.tracks[from + way]) this.$emit('move', this.tracks[from], from + way + 1)
    }
  }
}
</script>
