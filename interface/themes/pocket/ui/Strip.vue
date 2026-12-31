<template>
  <!-- The small display above the buttons -->
  <div class="pk-strip">
    <button type="button" class="pk-strip-in" :aria-label="name" @click="$emit('press')">
      <px-cover :src="cover" />
      <span class="pk-strip-text">
        <b>{{ title }}</b>
        <px-bar :pct="pct" :n="24" />
      </span>
      <span class="pk-strip-times"><slot /></span>
    </button>
    <slot name="over" />
  </div>
</template>

<script>
import PxBar from './Bar.vue'
import PxCover from './Cover.vue'

export default {
  name: 'PxStrip',
  components: { PxBar, PxCover },
  props: { cover: { type: String, default: '' }, title: { type: String, default: '' }, pct: { type: Number, default: 0 }, name: { type: String, default: '' } }
}
</script>
