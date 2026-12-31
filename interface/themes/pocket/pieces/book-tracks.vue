<template>
  <section v-if="facts.tracks.length">
    <h2 class="pk-h">Files x{{ facts.tracks.length }}</h2>
    <ul class="pk-files">
      <li v-for="track in all ? facts.tracks : facts.tracks.slice(0, 4)" :key="track.id"><px-icon n="music" :s="20" /><span>{{ track.name }}</span><small>{{ clock(track.seconds) }}</small></li>
    </ul>
    <button v-if="facts.tracks.length > 4" type="button" class="pk-more" @click="all = !all">{{ all ? 'Fewer' : `All ${facts.tracks.length}` }}</button>
  </section>
</template>

<script>
import PxIcon from '../ui/Icon.vue'
import { clock } from '../words'

export default { components: { PxIcon }, props: ['facts', 'act', 'options'], data: () => ({ all: false }), methods: { clock } }
</script>
