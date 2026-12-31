<template>
  <div class="p2-list">
    <px-trail v-if="look === 'trail'" :books="facts.entries" @open="act.open($event)" @play="act.play($event)" />
    <ul v-else-if="look === 'rows'" class="p2-rows">
      <px-line v-for="book in facts.entries" :key="book.id" v-bind="line(book)" @open="act.open(book.id)">
        <template #marks><px-icon v-if="book.downloaded" n="download" :s="20" /><px-icon v-if="book.feed" n="rss" :s="20" /></template>
      </px-line>
    </ul>
    <!-- A chest full of covers. There is nothing on them to play with: a tap opens the book -->
    <ul v-else class="p2-chest">
      <li v-for="book in facts.entries" :key="book.id" :data-entry="book.id" :class="{ on: book.playing, 'p2-row-broken': book.broken }">
        <button type="button" @click="act.open(book.id)">
          <px-pile v-if="book.kind === 'series'" :covers="book.folded ? book.folded.covers : [book.cover]">
            <em>{{ book.folded && book.folded.finished ? 'CLEAR!' : `x${book.books}` }}</em>
            <px-bar v-if="book.folded && book.folded.percent > 0" :pct="book.folded.percent" :n="10" />
          </px-pile>
          <span v-else class="p2-chest-cover">
            <px-cover :src="book.cover" />
            <em v-if="item(book).badge">{{ item(book).badge }}</em>
            <px-bar v-if="book.percent > 0 && !book.finished" :pct="book.percent" :n="10" />
          </span>
          <b>{{ book.title }}</b>
          <small>{{ item(book).sub }}</small>
          <small v-if="sorted(book, true)">{{ sorted(book, true) }}</small>
        </button>
      </li>
    </ul>
    <p v-if="facts.filtered && !facts.loading && !facts.entries.length" class="p2-note p2-note-big">Nothing matches</p>
    <div v-if="facts.filtered && !facts.loading" class="p2-btns p2-btns-mid"><px-button line word="Show all" @click="act.clearFilter()" /></div>
    <px-end :more="facts.entries.length < facts.total" :loading="facts.loading" :none="facts.entries.length || facts.filtered ? '' : facts.offline ? 'No connection' : 'Nothing here yet'" @more="act.more()" />
  </div>
</template>

<script>
import PxBar from '../ui/Bar.vue'
import PxButton from '../ui/Button.vue'
import PxCover from '../ui/Cover.vue'
import PxEnd from '../ui/End.vue'
import PxIcon from '../ui/Icon.vue'
import { bookFrom, bookItem, bookNotes } from '../ui/items'
import PxLine from '../ui/Line.vue'
import PxPile from '../ui/Pile.vue'
import PxTrail from '../ui/Trail.vue'
import { sortedText } from '../words'

export default {
  components: { PxBar, PxButton, PxCover, PxEnd, PxIcon, PxLine, PxPile, PxTrail },
  props: ['facts', 'act', 'options'],
  computed: {
    // The books of one series are a path, unless you want them as a list. Everything else is a chest full of covers
    look() {
      const { entries, rows } = this.facts
      if (rows) return 'rows'
      return entries.length > 1 && entries.every((book) => book.number) ? 'trail' : 'chest'
    }
  },
  methods: {
    item: bookItem,
    sorted: sortedText,
    line(book) {
      const { average } = book.rating || {}
      const { folded } = book
      return {
        id: book.id,
        covers: folded ? folded.covers : book.cover ? [book.cover] : [],
        number: book.number,
        title: `${book.title}${book.explicit ? ' (E)' : ''}`,
        sub: book.broken ? 'Its files are missing' : bookFrom(book),
        note: [sortedText(book), ...(sortedText(book) ? [] : bookNotes(book))].filter(Boolean).join(', '),
        pct: folded ? folded.percent : book.percent,
        done: folded ? folded.finished : book.finished,
        rating: average ? average.toFixed(1) : '',
        here: book.playing,
        broken: book.broken
      }
    }
  }
}
</script>
