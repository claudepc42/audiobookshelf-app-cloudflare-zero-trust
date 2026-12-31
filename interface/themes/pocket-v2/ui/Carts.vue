<template>
  <!-- What is on this phone are cartridges in a case. You see their upper edges, and pull one out to look at it. The bar above shows
       which of them take how much room -->
  <div class="p2-case">
    <div v-if="total" class="p2-memory" role="img" :aria-label="`${size(total)} in all`"><i v-for="(one, i) in sorted" :key="one.id" :class="`p2-mem-${i % 5}`" :style="{ flexGrow: Math.max(one.size, total / 150) }" /></div>
    <ol class="p2-carts">
      <li v-for="(one, i) in sorted" :key="one.id" :data-entry="one.id">
        <button type="button" class="p2-cart" @click="$emit('open', one.id)">
          <i :class="`p2-mem-${i % 5}`" />
          <span class="p2-cart-label"><px-cover :src="one.cover" :none="one.kind === 'podcast' ? 'mic' : 'headphone'" /><span><b>{{ one.title }}</b><small>{{ inside(one) }}</small></span><em v-if="one.finished">CLEAR!</em><px-icon n="chevron-right" :s="28" /></span>
        </button>
      </li>
    </ol>
  </div>
</template>

<script>
import { count, size } from '../words'
import PxCover from './Cover.vue'
import PxIcon from './Icon.vue'

export default {
  name: 'PxCarts',
  components: { PxCover, PxIcon },
  // Each as on the parts list, see downloads-page
  props: { items: { type: Array, required: true } },
  computed: {
    total() {
      return this.items.reduce((sum, one) => sum + one.size, 0)
    },
    // The biggest first: that is what you look for when there is no room left
    sorted() {
      return [...this.items].sort((a, b) => b.size - a.size)
    }
  },
  methods: {
    size,
    inside: ({ tracks, episodes, ebook, size: bytes }) => [tracks && count(tracks, 'track'), episodes && count(episodes, 'episode'), ebook, size(bytes)].filter(Boolean).join(', ')
  }
}
</script>
