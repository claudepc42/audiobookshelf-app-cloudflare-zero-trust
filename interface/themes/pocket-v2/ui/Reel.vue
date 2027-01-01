<template>
  <!-- A shelf: covers to push along. The frame wanders over them as you do, and the line below says what is in it. A slot `line` puts
       something else there -->
  <div class="p2-reel">
    <div ref="row" class="p2-reel-row" @scroll.passive="look">
      <div v-for="(one, i) in items" :key="one.id" class="p2-reel-item" :class="{ on: i === at }" :data-entry="one.id">
        <button type="button" class="p2-reel-cover" :aria-label="one.title" @click="$emit('open', one.id)">
          <px-pile :covers="one.covers" :none="one.none || 'headphone'"><em v-if="one.badge">{{ one.badge }}</em></px-pile>
        </button>
        <px-bar v-if="one.pct > 0 && !one.done" :pct="one.pct" :n="10" />
      </div>
    </div>
    <slot v-if="items[at] && $scopedSlots.line" name="line" :one="items[at]" />
    <div v-else-if="items[at]" class="p2-reel-line">
      <p class="p2-reel-says"><b>{{ items[at].title }}</b> {{ items[at].sub }}</p>
      <button v-if="items[at].canPlay" type="button" class="p2-play" :aria-label="`${items[at].playing ? $strings.ButtonPause : $strings.ButtonPlay} ${items[at].title}`" @click="$emit('play', items[at].id)"><px-icon :n="items[at].playing ? 'pause-solid' : 'play'" :s="24" /></button>
    </div>
  </div>
</template>

<script>
import PxBar from './Bar.vue'
import PxIcon from './Icon.vue'
import PxPile from './Pile.vue'

export default {
  name: 'PxReel',
  components: { PxBar, PxIcon, PxPile },
  // Each { id, covers, title, sub, badge, pct, done, canPlay, playing, none }
  props: { items: { type: Array, required: true } },
  data: () => ({ at: 0 }),
  watch: {
    'items.length'() {
      this.$nextTick(this.look)
    }
  },
  methods: {
    look() {
      const { row } = this.$refs
      const way = row ? row.scrollWidth - row.clientWidth : 0
      this.at = way > 4 ? Math.round((row.scrollLeft / way) * (this.items.length - 1)) : 0
      if (this.at >= this.items.length) this.at = Math.max(0, this.items.length - 1)
    }
  }
}
</script>
