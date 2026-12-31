<template>
  <div class="pk-card">
    <button type="button" class="pk-card-in" :aria-label="title" @click="$emit('open')">
      <span class="pk-card-cover"><px-cover v-for="(cover, i) in covers.length ? covers.slice(0, 1) : ['']" :key="i" :src="cover" :none="none" /><em v-if="badge">{{ badge }}</em></span>
      <px-bar v-if="pct > 0 && pct < 100" :pct="pct" :n="10" />
      <template v-if="text"><b>{{ title }}</b><small>{{ sub }}</small></template>
    </button>
    <button v-if="canPlay" type="button" class="pk-play" :aria-label="playing ? 'Pause' : 'Play'" @click="$emit('play')"><px-icon :n="playing ? 'pause-solid' : 'play'" :s="20" /></button>
  </div>
</template>

<script>
import PxBar from './Bar.vue'
import PxCover from './Cover.vue'
import PxIcon from './Icon.vue'

export default {
  name: 'PxCard',
  components: { PxBar, PxCover, PxIcon },
  props: { covers: { type: Array, default: () => [] }, none: { type: String, default: 'headphone' }, title: { type: String, default: '' }, sub: { type: String, default: '' }, badge: { type: String, default: '' }, pct: { type: Number, default: 0 }, text: Boolean, canPlay: Boolean, playing: Boolean }
}
</script>
