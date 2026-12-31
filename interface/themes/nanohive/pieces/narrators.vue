<template>
  <div>
    <div id="bookshelf" class="w-full h-full p-4 overflow-y-auto">
      <div class="flex items-center flex-wrap gap-2 mb-4">
        <p class="mr-auto text-sm" style="color: #9a9085">{{ countText }}</p>
        <ui-text-input :value="facts.query" :placeholder="words.search" clearable style="width: 190px" @input="act.search" />
        <ui-dropdown :value="facts.order" :items="orders" small style="width: 160px" @input="act.sort" />
      </div>
      <ui-near-rows v-slot="{ item: narrator }" :items="facts.narrators" class="nh-nr-grid">
        <narrator-card :key="narrator.id" :narrator="narrator" :book-forms="words.bookForms" />
      </ui-near-rows>
    </div>
  </div>
</template>

<script>
import NarratorCard from '../NarratorCard.vue'
import { narratorWords, wordFor } from '../words'

// NH source: narrators page redesign (enhancements.js:6582-6794) — cover-collage card grid, a name
// filter, a sort control (most books / name), and a localized "N Narrators" count
export default {
  components: { NarratorCard },
  props: {
    facts: { type: Object, required: true },
    act: { type: Object, required: true }
  },
  computed: {
    words() {
      return narratorWords(this.$languageCodes?.current)
    },
    orders() {
      return [
        { text: this.words.sortBooks, value: 'books' },
        { text: this.words.sortName, value: 'name' }
      ]
    },
    countText() {
      const { narrators, total, query } = this.facts
      return `${query.trim() ? `${narrators.length} / ` : ''}${total} ${wordFor(total, this.words.narratorForms)}`
    }
  }
}
</script>

<style>
/* NH source: #nh-narrators grid (core.js:1382,1430). */
.nh-nr-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 16px;
}
</style>
