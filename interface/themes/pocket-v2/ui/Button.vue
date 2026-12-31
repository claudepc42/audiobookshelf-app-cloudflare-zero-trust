<template>
  <!-- The full button. `line`: a second one, with a thin line. `wide`: it takes the room that is left -->
  <button type="button" class="p2-btn" :class="{ 'p2-btn-line': line, 'p2-btn-small': small, 'p2-btn-wide': wide }" @click="$emit('click', $event)">
    <px-icon v-if="icon" :n="icon" :s="size" />
    <px-says v-if="word" :word="word" :all="all" />
  </button>
</template>

<script>
import PxIcon from './Icon.vue'
import PxSays from './Says.vue'

export default {
  name: 'PxButton',
  components: { PxIcon, PxSays },
  // all: the other words it can say, see Says.vue
  props: { word: { type: String, default: '' }, all: { type: Array, default: () => [] }, icon: { type: String, default: '' }, line: Boolean, small: Boolean, wide: Boolean },
  computed: {
    size() {
      if (this.small) return this.word ? 20 : 22
      return this.icon === 'solid' ? 26 : 23
    }
  }
}
</script>
