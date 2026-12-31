<template>
  <div class="pk-list">
    <h2 class="pk-h">New episodes</h2>
    <ul class="pk-episodes"><px-episode v-for="one in facts.entries" :key="one.id" :one="one" @do="run" /></ul>
    <px-end :loading="facts.loading" :none="facts.entries.length ? '' : 'Nothing new'" />
  </div>
</template>

<script>
import PxEnd from '../ui/End.vue'
import PxEpisode from '../ui/Episode.vue'

export default {
  components: { PxEnd, PxEpisode },
  props: ['facts', 'act', 'options'],
  methods: {
    run(what, id) {
      this.act[what](id)
    }
  }
}
</script>
