<template>
  <!-- Up to three covers on top of each other. How far the lower ones look out is --by in the styles -->
  <span class="p2-pile" :class="`p2-pile-${pile.length}`"><px-cover v-for="(cover, i) in pile" :key="i" :src="cover" :none="none" /><slot /></span>
</template>

<script>
import PxCover from './Cover.vue'

export default {
  name: 'PxPile',
  components: { PxCover },
  props: { covers: { type: Array, default: () => [] }, none: { type: String, default: 'headphone' } },
  computed: {
    pile() {
      return this.covers.length ? this.covers.slice(0, 3) : ['']
    }
  }
}
</script>
