<template>
  <!-- A pop-up: a window on the display. The buttons below stay where they are -->
  <div v-if="open" class="p2-over" :class="[`p2-over-${at}`, { 'p2-over-top': front, 'p2-over-typing': typing }]" @click.self="$emit('close')" @focusin="typing = typing || $event.target.matches('input:not([type=date], [type=range]), textarea')">
    <section class="p2-win" role="dialog" :aria-label="title">
      <header v-if="title || closes" class="p2-win-head">
        <b :class="{ 'p2-win-long': title.length > 22 }">{{ title }}</b>
        <button v-if="closes" type="button" class="p2-ib" aria-label="Close" @click="$emit('close')"><px-icon n="close" /></button>
      </header>
      <slot name="top" />
      <div ref="body" class="p2-win-body"><slot /></div>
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
  // at: middle, bottom (a box of text), right (the menu), full (all of the display) or low (the lower part, so that you see what
  // changes above it). front: above other windows. own: not one of the app's pop-ups, see windows.js
  props: { open: Boolean, title: { type: String, default: '' }, closes: { type: Boolean, default: true }, at: { type: String, default: 'middle' }, front: Boolean, own: Boolean },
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
