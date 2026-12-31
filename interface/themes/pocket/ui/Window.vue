<template>
  <!-- A pop-up: a window on the display. The buttons below stay where they are -->
  <div v-if="open" class="pk-over" :class="[`pk-over-${at}`, { 'pk-over-top': front, 'pk-over-typing': typing }]" @click.self="$emit('close')" @focusin="typing = typing || $event.target.matches('input:not([type=date]), textarea')">
    <section class="pk-win" role="dialog" :aria-label="title">
      <header v-if="title || closes" class="pk-win-head">
        <b>{{ title }}</b>
        <button v-if="closes" type="button" class="pk-ib" aria-label="Close" @click="$emit('close')"><px-icon n="close" /></button>
      </header>
      <slot name="top" />
      <div class="pk-win-body"><slot /></div>
      <slot name="foot" />
    </section>
  </div>
</template>

<script>
import PxIcon from './Icon.vue'
import { isWindow } from './windows'

export default {
  name: 'PxWindow',
  components: { PxIcon },
  mixins: [isWindow],
  // at: middle, bottom (a box of text) or right (the menu). front: above other windows
  props: { open: Boolean, title: { type: String, default: '' }, closes: { type: Boolean, default: true }, at: { type: String, default: 'middle' }, front: Boolean },
  data: () => ({ typing: false }),
  computed: {
    isOpen() {
      return this.open
    }
  },
  watch: {
    open() {
      this.typing = false
    }
  },
  methods: {
    shut() {
      this.$emit('close')
    }
  }
}
</script>
