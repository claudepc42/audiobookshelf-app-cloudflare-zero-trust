<template>
  <!-- A number on a line: pull the handle, or tap where it should go. It counts when you let go -->
  <span class="p2-range">
    <span ref="track" class="p2-range-track" @click="tap">
      <i :style="{ width: `${at}%` }" />
      <b role="slider" tabindex="0" :aria-label="name" :aria-valuemin="from" :aria-valuemax="to" :aria-valuenow="now" :aria-valuetext="`${now}${unit}`" :style="{ left: `${at}%` }" @click.stop @pointerdown="take" @pointermove="pull" @pointerup="drop" @pointercancel="leave" @keydown.left.prevent="go(value - step)" @keydown.right.prevent="go(value + step)" />
    </span>
    <small>{{ now }}{{ unit }}</small>
  </span>
</template>

<script>
// The handle you see is 18 wide, what you can take hold of 44
const BESIDE = 12

export default {
  name: 'PxRange',
  props: { name: { type: String, default: '' }, value: { type: Number, default: 0 }, from: { type: Number, default: 0 }, to: { type: Number, default: 100 }, step: { type: Number, default: 1 }, unit: { type: String, default: '' } },
  data: () => ({ pulled: null }),
  computed: {
    now() {
      return this.pulled === null ? this.value : this.pulled
    },
    at() {
      return Math.max(0, Math.min(100, ((this.now - this.from) / (this.to - this.from)) * 100))
    }
  },
  methods: {
    fit(number) {
      return Math.max(this.from, Math.min(this.to, this.from + Math.round((number - this.from) / this.step) * this.step))
    },
    go(number) {
      const fits = this.fit(number)
      if (fits !== this.value) this.$emit('set', fits)
    },
    tap({ clientX }) {
      const { left, width } = this.$refs.track.getBoundingClientRect()
      this.go(this.from + ((clientX - left) / width) * (this.to - this.from))
    },
    take(event) {
      event.currentTarget.setPointerCapture?.(event.pointerId)
      this.start = { x: event.clientX, value: this.value }
    },
    pull({ clientX }) {
      if (!this.start || (this.pulled === null && Math.abs(clientX - this.start.x) < 3)) return
      this.pulled = this.fit(this.start.value + ((clientX - this.start.x) / this.$refs.track.clientWidth) * (this.to - this.from))
    },
    drop(event) {
      const { left, width } = event.currentTarget.getBoundingClientRect()
      if (this.pulled !== null) this.go(this.pulled)
      // A finger that comes down close to the handle meant the place beside it
      else if (Math.abs(event.clientX - left - width / 2) > BESIDE) this.tap(event)
      this.leave()
    },
    leave() {
      this.start = null
      this.pulled = null
    }
  }
}
</script>
