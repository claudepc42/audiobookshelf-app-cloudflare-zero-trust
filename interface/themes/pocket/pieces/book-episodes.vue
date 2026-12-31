<template>
  <section>
    <h2 class="pk-h">Episodes x{{ facts.total }}</h2>
    <div class="pk-tools">
      <button type="button" class="pk-cmd" :class="{ on: facts.filtered }" @click="act.showFilter()">{{ filter }}</button>
      <button type="button" class="pk-cmd" @click="act.showSort()">{{ facts.sortedBy || 'Sort' }} {{ facts.descending ? '↓' : '↑' }}</button>
      <button v-if="facts.admin && !facts.looking" type="button" class="pk-cmd" @click="act.lookForNew()">Look for new</button>
      <span v-else-if="facts.looking">Looking...</span>
    </div>
    <div v-if="facts.queued || facts.arriving.length" class="pk-tools"><span>{{ facts.arriving.length ? `Server is getting ${facts.arriving.join(', ')}` : '' }} {{ facts.queued ? `${facts.queued} waiting` : '' }}</span><button v-if="facts.admin && facts.queued" type="button" class="pk-cmd" @click="act.clearQueue()">Clear</button></div>
    <ul class="pk-episodes"><px-episode v-for="one in facts.entries" :key="one.id" :one="one" @do="run" /></ul>
    <p v-if="!facts.entries.length" class="pk-note">{{ facts.total ? 'None of them match' : 'No episodes yet' }}</p>
  </section>
</template>

<script>
import PxEpisode from '../ui/Episode.vue'

const FILTERS = { all: 'All', incomplete: 'Not done', inProgress: 'Started', complete: 'Done', downloaded: 'Saved' }

export default {
  components: { PxEpisode },
  props: ['facts', 'act', 'options'],
  computed: {
    filter() {
      return FILTERS[this.facts.filter] || this.facts.filter
    }
  },
  methods: {
    run(what, id) {
      this.act[what](id)
    }
  }
}
</script>
