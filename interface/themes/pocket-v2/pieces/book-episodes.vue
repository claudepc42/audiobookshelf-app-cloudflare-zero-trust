<template>
  <section>
    <h2 class="p2-h">Episodes x{{ facts.total }}</h2>
    <div class="p2-tools p2-tools-lists">
      <px-select name="Filter" :choices="filters" :value="facts.filter" @pick="act.filterBy($event)" />
      <px-select name="Sort" :choices="facts.sorts" :value="sorted" :text="facts.sortedBy" @pick="act.sortBy($event)">
        <template #mark><px-icon :n="arrow" :s="20" /></template>
        <template #more="{ one }"><px-icon v-if="one.id === sorted" :n="arrow" :s="20" /></template>
      </px-select>
      <px-button v-if="facts.admin" small icon="reload" :class="{ 'p2-blink': facts.looking }" :disabled="facts.looking" aria-label="Look for new episodes" @click="act.lookForNew()" />
    </div>
    <div v-if="facts.queued || facts.arriving.length" class="p2-coming">
      <p><template v-if="facts.arriving.length">Server is getting {{ facts.arriving.join(', ') }}</template><br v-if="facts.arriving.length && facts.queued" /><template v-if="facts.queued">{{ facts.queued }} waiting</template></p>
      <button v-if="facts.admin && facts.queued" type="button" class="p2-ib" aria-label="Clear the queue" @click="act.clearQueue()"><px-icon n="close" /></button>
    </div>
    <ul class="p2-episodes"><px-episode v-for="one in facts.entries" :key="one.id" :one="one" @do="run" /></ul>
    <p v-if="!facts.entries.length" class="p2-note">{{ facts.total ? 'None of them match' : 'No episodes yet' }}</p>
  </section>
</template>

<script>
import PxButton from '../ui/Button.vue'
import PxEpisode from '../ui/Episode.vue'
import PxIcon from '../ui/Icon.vue'
import PxSelect from '../ui/Select.vue'

const FILTERS = { all: 'LabelAll', incomplete: 'Not done', inProgress: 'Started', complete: 'Done', downloaded: 'Saved' }

export default {
  components: { PxButton, PxEpisode, PxIcon, PxSelect },
  props: ['facts', 'act', 'options'],
  computed: {
    filters() {
      return this.facts.filters.map(({ id, name }) => ({ id, name: this.$strings[FILTERS[id]] || FILTERS[id] || name }))
    },
    sorted() {
      return this.facts.sorts.find(({ chosen }) => chosen)?.id || ''
    },
    arrow() {
      return this.facts.descending ? 'arrow-down' : 'arrow-up'
    }
  },
  methods: {
    run(what, id) {
      this.act[what](id)
    }
  }
}
</script>
