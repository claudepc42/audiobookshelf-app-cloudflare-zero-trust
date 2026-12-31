<template>
  <!-- A button that goes on while you hold it -->
  <button type="button" class="p2-step" :disabled="off" @pointerdown="hold" @pointerup="stop" @pointerleave="stop" @pointercancel="stop" @contextmenu.prevent @click="press"><slot /></button>
</template>

<script>
const FIRST = 420
const THEN = 90

export default {
  name: 'PxStep',
  props: { off: Boolean },
  watch: {
    off(now) {
      if (now) this.stop()
    }
  },
  beforeDestroy() {
    this.stop()
  },
  methods: {
    hold() {
      this.stop()
      this.went = false
      this.timer = setTimeout(() => {
        this.went = true
        this.timer = setInterval(() => this.$emit('step'), THEN)
      }, FIRST)
    },
    stop() {
      clearTimeout(this.timer)
      clearInterval(this.timer)
    },
    // Holding it was not pressing it
    press() {
      if (!this.went) this.$emit('step')
      this.went = false
    }
  }
}
</script>
