<template>
  <div class="nh-cl-emblem" :style="{ '--nh-cl-bg': background }">
    <span class="material-symbols nh-cl-wm" aria-hidden="true">{{ facts.icon }}</span>
    <span class="material-symbols nh-cl-ico">{{ facts.icon }}</span>
  </div>
</template>

<script>
import { emblemBg } from '../emblem'

// NH source: collection icon-emblem (enhancements.js:8041-8051, core.js:1721-1738),
// replaces the native two-book cover collage
export default {
  props: {
    facts: { type: Object, required: true }
  },
  computed: {
    background() {
      return emblemBg(this.facts.color)
    }
  }
}
</script>
