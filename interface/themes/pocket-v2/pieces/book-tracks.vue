<template>
  <section v-if="facts.tracks.length">
    <h2 class="p2-h">Files x{{ facts.tracks.length }}</h2>
    <ul class="p2-files">
      <li v-for="track in all ? facts.tracks : facts.tracks.slice(0, 4)" :key="track.id"><px-icon n="music" :s="20" /><span>{{ track.name }}</span><small>{{ clock(track.seconds) }}</small></li>
    </ul>
    <px-more v-if="facts.tracks.length > 4" :word="all ? 'Fewer' : `All ${facts.tracks.length}`" :less="all" @click="all = !all" />
  </section>
</template>

<script>
import PxIcon from '../ui/Icon.vue'
import PxMore from '../ui/More.vue'
import { clock } from '../words'

export default { components: { PxIcon, PxMore }, props: ['facts', 'act', 'options'], data: () => ({ all: false }), methods: { clock } }
</script>
