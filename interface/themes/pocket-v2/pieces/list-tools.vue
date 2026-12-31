<template>
  <div class="p2-tools" :class="{ 'p2-tools-series': one }">
    <b class="p2-tools-title">{{ title }}<small v-if="sorted">{{ sorted }}</small></b>
    <button v-if="facts.canDownload" type="button" class="p2-ib" aria-label="Download all" @click="act.download()"><px-icon n="download" /></button>
    <button v-if="facts.canFold" type="button" class="p2-ib" :class="{ on: facts.folded }" :aria-label="facts.folded ? 'Show every book' : 'Fold series together'" @click="act.fold()"><px-icon n="archive" /></button>
    <button v-if="facts.canArrange" type="button" class="p2-ib" :class="{ on: facts.filtered }" aria-label="Filter" @click="act.showFilter()"><px-icon n="filter" /></button>
    <button v-if="facts.canArrange" type="button" class="p2-ib" :aria-label="`Sort, now by ${sorted || facts.sortedBy}`" @click="act.showSort()"><px-icon :n="facts.descending ? 'arrow-down' : 'arrow-up'" /></button>
    <button v-if="facts.hasViews" type="button" class="p2-ib" :aria-label="facts.rows ? 'Show covers' : 'Show a list'" @click="act.changeView()"><px-icon :n="facts.rows ? 'grid-2x2-2' : 'list-box'" /></button>
    <px-button v-if="facts.canTidy" small line :word="$strings.HeaderTidyAuthors" @click="act.tidy()" />
  </div>
</template>

<script>
import PxButton from '../ui/Button.vue'
import PxIcon from '../ui/Icon.vue'

// What the list is sorted by, in the words of the window for it
const WAYS = {
  'media.metadata.title': 'LabelTitle',
  'media.metadata.authorName': 'LabelAuthorFirstLast',
  'media.metadata.authorNameLF': 'LabelAuthorLastFirst',
  'media.metadata.author': 'LabelAuthor',
  'media.metadata.publishedYear': 'LabelPublishYear',
  size: 'LabelSize',
  'media.duration': 'LabelDuration',
  'media.numTracks': 'LabelNumberOfEpisodes',
  birthtimeMs: 'LabelFileBirthtime',
  mtimeMs: 'LabelFileModified',
  progress: 'LabelLibrarySortByProgress',
  'progress.createdAt': 'LabelLibrarySortByProgressStarted',
  'progress.finishedAt': 'LabelLibrarySortByProgressFinished',
  random: 'LabelRandomly'
}

export default {
  components: { PxButton, PxIcon },
  props: ['facts', 'act', 'options'],
  computed: {
    one() {
      return this.facts.screen === 'one-series'
    },
    title() {
      const { total, title, screen } = this.facts
      if (this.one) return title
      const name = title || (screen === 'narrators' ? 'Narrators' : '')
      // One is one. The app only has the word for several, and other languages than English have other rules
      return `${total} ${total === 1 && /^en/.test(document.documentElement.lang || 'en') && /[^s]s$/.test(name) && name !== 'Series' ? name.slice(0, -1) : name}`
    },
    sorted() {
      const { canArrange, sortedBy, descending } = this.facts
      if (!canArrange) return ''
      if (sortedBy === 'addedAt') return descending ? 'newest first' : 'oldest first'
      return this.$strings[WAYS[sortedBy]] || ''
    }
  }
}
</script>
