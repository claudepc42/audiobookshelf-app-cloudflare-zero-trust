<template>
  <div class="pk-list">
    <px-trail v-if="look === 'trail'" :books="facts.entries" @open="act.open($event)" @play="act.play($event)" />
    <ul v-else-if="look === 'rows'" class="pk-rows">
      <px-line v-for="book in facts.entries" :key="book.id" v-bind="line(book)" @open="act.open(book.id)" @play="act.play(book.id)">
        <template #marks><px-icon v-if="book.downloaded" n="download" :s="20" /><px-icon v-if="book.feed" n="rss" :s="20" /></template>
      </px-line>
    </ul>
    <ul v-else class="pk-chest">
      <li v-for="book in facts.entries" :key="book.id" :data-entry="book.id" :class="{ on: book.playing, plays: book.canPlay, 'pk-row-broken': book.broken }">
        <button type="button" @click="act.open(book.id)">
          <px-cover :src="book.cover" />
          <em v-if="item(book).badge">{{ item(book).badge }}</em>
          <px-bar v-if="book.percent > 0 && !book.finished" :pct="book.percent" :n="10" />
          <b>{{ book.title }}</b>
          <small>{{ sorted(book, true) || item(book).sub }}</small>
        </button>
        <button v-if="book.canPlay" type="button" class="pk-play" :aria-label="book.playing ? 'Pause' : 'Play'" @click="act.play(book.id)"><px-icon :n="book.playing ? 'pause-solid' : 'play'" :s="20" /></button>
      </li>
    </ul>
    <div v-if="facts.filtered && !facts.loading && !facts.entries.length" class="pk-start"><p>Nothing matches</p></div>
    <button v-if="facts.filtered" type="button" class="pk-more" @click="act.clearFilter()">Show all</button>
    <px-end :more="facts.entries.length < facts.total" :loading="facts.loading" :none="facts.entries.length || facts.filtered ? '' : facts.offline ? 'No connection' : 'Nothing here yet'" @more="act.more()" />
  </div>
</template>

<script>
import PxBar from '../ui/Bar.vue'
import PxCover from '../ui/Cover.vue'
import PxEnd from '../ui/End.vue'
import PxIcon from '../ui/Icon.vue'
import { bookItem, bookNotes } from '../ui/items'
import PxLine from '../ui/Line.vue'
import PxTrail from '../ui/Trail.vue'
import { sortedText } from '../words'

export default {
  components: { PxBar, PxCover, PxEnd, PxIcon, PxLine, PxTrail },
  props: ['facts', 'act', 'options'],
  computed: {
    // The books of one series are a trail, unless you want them as a list. Everything else is a chest full of covers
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
      return {
        id: book.id,
        covers: book.cover ? [book.cover] : [],
        number: book.number,
        title: `${book.title}${book.explicit ? ' (E)' : ''}`,
        sub: book.broken ? 'Its files are missing' : book.kind === 'episode' ? book.podcast : book.author,
        note: [sortedText(book), ...(sortedText(book) ? [] : bookNotes(book))].filter(Boolean).join(', '),
        pct: book.percent,
        done: book.finished,
        rating: average ? average.toFixed(1) : '',
        here: book.playing,
        broken: book.broken,
        canPlay: book.canPlay,
        playing: book.playing,
        starting: book.starting
      }
    }
  }
}
</script>
