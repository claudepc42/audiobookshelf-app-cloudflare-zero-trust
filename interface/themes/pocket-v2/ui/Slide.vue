<template>
  <!-- Where you are, with a handle. Only the handle takes you somewhere else, and only when you pull it. Touching the bar, or the
       handle without moving it, does nothing: nobody should lose their place by accident -->
  <div ref="bar" class="p2-slide" :class="{ 'p2-slide-on': pulled !== null, 'p2-slide-off': off }">
    <px-bar :pct="at * 100" :n="28" />
    <span
      role="slider"
      class="p2-slide-grip"
      :tabindex="off ? -1 : 0"
      :aria-label="name"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="Math.round(at * 100)"
      :aria-valuetext="says(at)"
      :aria-disabled="String(!!off)"
      :style="{ left: `${at * 100}%` }"
      @pointerdown="take"
      @pointermove="pull"
      @pointerup="drop"
      @pointercancel="leave"
      @keydown.left.prevent="step(-1)"
      @keydown.right.prevent="step(1)"
    />
    <b v-if="pulled !== null" class="p2-slide-says" :style="{ left: `${12 + at * 76}%` }">{{ says(at) }}</b>
  </div>
</template>

<script>
import PxBar from './Bar.vue'

// How far a finger has to go before it counts
const MEANT = 7

export default {
  name: 'PxSlide',
  components: { PxBar },
  // says: turns a place on the bar into a time. step: how much of the bar an arrow key is worth
  props: { share: { type: Number, default: 0 }, name: { type: String, default: '' }, says: { type: Function, required: true }, off: Boolean, by: { type: Number, default: 0.02 } },
  data: () => ({ pulled: null }),
  computed: {
    at() {
      return Math.max(0, Math.min(1, this.pulled === null ? this.share : this.pulled))
    }
  },
  methods: {
    take(event) {
      if (this.off) return
      event.currentTarget.setPointerCapture?.(event.pointerId)
      this.from = { x: event.clientX, share: this.share }
    },
    pull({ clientX }) {
      if (!this.from) return
      const went = clientX - this.from.x
      if (this.pulled === null && Math.abs(went) < MEANT) return
      this.pulled = Math.max(0, Math.min(1, this.from.share + went / this.$refs.bar.clientWidth))
    },
    drop() {
      if (this.pulled !== null) this.$emit('go', this.at)
      this.leave()
    },
    leave() {
      this.from = null
      this.pulled = null
    },
    step(way) {
      if (!this.off) this.$emit('go', Math.max(0, Math.min(1, this.share + way * this.by)))
    }
  }
}
</script>
