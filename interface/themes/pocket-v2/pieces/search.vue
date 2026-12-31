<template>
  <div class="p2-page p2-search">
    <div class="p2-tools p2-search-field"><px-icon n="search" /><input ref="field" class="p2-field" type="search" :value="facts.text" placeholder="Name, writer, series..." :aria-label="$strings.ButtonSearch" @input="act.type($event.target.value)" /></div>
    <p v-if="facts.busy" class="p2-note p2-note-big">Looking...</p>
    <template v-for="group in groups">
      <h2 :key="group.kind" class="p2-h">{{ group.name }}</h2>
      <ul :key="`${group.kind} list`" class="p2-rows">
        <px-line v-for="hit in group.hits" :id="hit.id" :key="hit.id" :covers="hit.kind === 'tag' ? null : hit.covers" :none="group.none" :title="hit.title" :sub="[hit.subtitle, hit.author].filter(Boolean).join(', ')" :note="copies(hit).length ? '' : hit.library" :rating="hit.rating && hit.rating.average ? hit.rating.average.toFixed(1) : ''" @open="act.open(hit.id)">
          <!-- The same in several libraries: a tap on a name opens it there -->
          <template v-if="copies(hit).length" #below><span class="p2-copies"><button type="button" class="p2-link" @click="act.open(hit.id)">{{ hit.library }}</button><button v-for="copy in copies(hit)" :key="copy.id" type="button" class="p2-link" :data-entry="copy.id" @click="act.openCopy(copy.id)">{{ copy.library }}</button></span></template>
        </px-line>
      </ul>
    </template>
    <p v-if="!facts.busy && facts.searched && !facts.hits.length" class="p2-note p2-note-big">Nothing found for “{{ facts.searched }}”</p>
  </div>
</template>

<script>
import PxIcon from '../ui/Icon.vue'
import PxLine from '../ui/Line.vue'
import { pad } from '../ui/pad'

// A name is a word of the app where it has one
const KINDS = { book: ['LabelBooks', 'headphone'], podcast: ['LabelPodcasts', 'rss'], episode: ['HeaderEpisodes', 'rss'], series: ['LabelSeries', 'archive'], author: ['LabelAuthors', 'user'], narrator: ['Voices', 'mic'], tag: ['LabelTags', 'label'] }

export default {
  components: { PxIcon, PxLine },
  props: ['facts', 'act', 'options'],
  computed: {
    groups() {
      return Object.entries(KINDS)
        .map(([kind, [name, none]]) => ({ kind, name: this.$strings[name] || name, none, hits: this.facts.hits.filter((hit) => hit.kind === kind) }))
        .filter(({ hits }) => hits.length)
    }
  },
  mounted() {
    // More room for what is found
    pad.low = true
    if (!this.facts.text) this.$refs.field.focus({ preventScroll: true })
  },
  beforeDestroy() {
    pad.low = false
  },
  methods: {
    copies(hit) {
      return this.facts.copies.filter((copy) => copy.of === hit.id)
    }
  }
}
</script>
