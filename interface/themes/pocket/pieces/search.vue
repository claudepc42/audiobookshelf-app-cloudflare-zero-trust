<template>
  <div class="pk-page pk-search">
    <div class="pk-tools"><px-icon n="search" /><input ref="field" class="pk-field" type="search" :value="facts.text" placeholder="Name, writer, series..." aria-label="Search" @input="act.type($event.target.value)" /></div>
    <p v-if="facts.busy" class="pk-note pk-note-big">Looking...</p>
    <template v-for="group in groups">
      <h2 :key="group.kind" class="pk-h">{{ group.name }}</h2>
      <ul :key="`${group.kind} list`" class="pk-rows">
        <px-line v-for="hit in group.hits" :id="hit.id" :key="hit.id" :covers="hit.kind === 'tag' ? null : hit.covers" :none="group.none" :title="hit.title" :sub="[hit.subtitle, hit.author].filter(Boolean).join(', ')" :note="hit.library" :rating="hit.rating && hit.rating.average ? hit.rating.average.toFixed(1) : ''" @open="act.open(hit.id)">
          <span v-if="copies(hit).length" class="pk-copies"><button v-for="copy in copies(hit)" :key="copy.id" type="button" class="pk-cmd" :data-entry="copy.id" @click="act.openCopy(copy.id)">{{ copy.library }}</button></span>
        </px-line>
      </ul>
    </template>
    <p v-if="!facts.busy && facts.searched && !facts.hits.length" class="pk-note pk-note-big">Nothing found for “{{ facts.searched }}”</p>
  </div>
</template>

<script>
import PxIcon from '../ui/Icon.vue'
import PxLine from '../ui/Line.vue'

const KINDS = { book: ['Books', 'headphone'], podcast: ['Podcasts', 'rss'], episode: ['Episodes', 'rss'], series: ['Series', 'archive'], author: ['Authors', 'user'], narrator: ['Voices', 'mic'], tag: ['Tags', 'label'] }

export default {
  components: { PxIcon, PxLine },
  props: ['facts', 'act', 'options'],
  computed: {
    groups() {
      return Object.entries(KINDS)
        .map(([kind, [name, none]]) => ({ kind, name, none, hits: this.facts.hits.filter((hit) => hit.kind === kind) }))
        .filter(({ hits }) => hits.length)
    }
  },
  mounted() {
    if (!this.facts.text) this.$refs.field.focus({ preventScroll: true })
  },
  methods: {
    copies(hit) {
      return this.facts.copies.filter((copy) => copy.of === hit.id)
    }
  }
}
</script>
