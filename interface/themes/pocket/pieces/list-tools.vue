<template>
  <div class="pk-tools" :class="{ 'pk-tools-series': one }">
    <b class="pk-tools-title">{{ one ? '' : `${facts.total} ` }}{{ facts.title || (facts.screen === 'narrators' ? 'voices' : '') }}</b>
    <button v-if="facts.canDownload" type="button" class="pk-ib" aria-label="Download all" @click="act.download()"><px-icon n="download" /></button>
    <button v-if="facts.canFold" type="button" class="pk-ib" :class="{ on: facts.folded }" :aria-label="facts.folded ? 'Show every book' : 'Fold series together'" @click="act.fold()"><px-icon n="archive" /></button>
    <button v-if="facts.canArrange" type="button" class="pk-ib" :class="{ on: facts.filtered }" aria-label="Filter" @click="act.showFilter()"><px-icon n="filter" /></button>
    <button v-if="facts.canArrange" type="button" class="pk-ib" :aria-label="`Sort, now by ${facts.sortedBy}`" @click="act.showSort()"><px-icon :n="facts.descending ? 'arrow-down' : 'arrow-up'" /></button>
    <button v-if="facts.hasViews" type="button" class="pk-ib" :aria-label="facts.rows ? 'Show covers' : 'Show a list'" @click="act.changeView()"><px-icon :n="facts.rows ? 'grid-2x2-2' : 'list-box'" /></button>
    <button v-if="facts.canTidy" type="button" class="pk-cmd" @click="act.tidy()">Tidy authors</button>
  </div>
</template>

<script>
import PxIcon from '../ui/Icon.vue'

export default {
  components: { PxIcon },
  props: ['facts', 'act', 'options'],
  computed: {
    one() {
      return this.facts.screen === 'one-series'
    }
  }
}
</script>
