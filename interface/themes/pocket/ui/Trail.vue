<template>
  <!-- A series as a trail: from book to book, back and forth. You stand where you are, and what is behind you has a flag -->
  <div>
  <div v-if="now" class="pk-box pk-trail-here">
    <button type="button" @click="$emit('open', now.id)"><small>{{ now.percent > 0 ? 'You are here' : 'Up next' }}</small><b>{{ now.number }} {{ now.title }}</b></button>
    <button v-if="now.canPlay" type="button" class="pk-play" :aria-label="`${now.playing ? 'Pause' : 'Play'} ${now.title}`" @click="$emit('play', now.id)"><px-icon :n="now.playing ? 'pause-solid' : 'play'" :s="28" /></button>
  </div>
  <ol class="pk-trail">
    <li v-for="(book, i) in books" :key="book.id" :data-entry="book.id" class="pk-stop" :class="[way(i), { on: i === here, done: book.finished, broken: book.broken }]" :style="{ gridColumn: column(i) + 1, gridRow: row(i) + 1 }">
      <button type="button" :aria-label="`${book.number} ${book.title}`" @click="$emit('open', book.id)">
        <px-cover :src="book.cover" />
        <b>{{ book.number || i + 1 }}</b>
        <px-sprite v-if="book.finished" :rows="FLAG" :u="2" class="pk-stop-flag" />
        <span v-if="i === here" class="pk-stop-me"><px-sprite :rows="outline(RUNNER[1])" :u="2" class="pk-step-back" /><px-sprite :rows="RUNNER[1]" :u="2" class="pk-step-front" /></span>
        <px-bar v-if="book.percent > 0 && !book.finished" :pct="book.percent" :n="8" />
      </button>
    </li>
  </ol>
  </div>
</template>

<script>
import { FLAG, outline, RUNNER } from '../sprites'
import PxBar from './Bar.vue'
import PxCover from './Cover.vue'
import PxIcon from './Icon.vue'
import PxSprite from './Sprite.vue'

const ACROSS = 4

export default {
  name: 'PxTrail',
  components: { PxBar, PxCover, PxIcon, PxSprite },
  props: { books: { type: Array, required: true } },
  data: () => ({ FLAG, RUNNER }),
  computed: {
    // The book you are in, or else the first one you have not finished
    here() {
      const started = this.books.findIndex((book) => book.percent > 0 && !book.finished)
      return started < 0 ? this.books.findIndex((book) => !book.finished) : started
    },
    // Nothing when you are through with all of them
    now() {
      return this.books[this.here]
    }
  },
  methods: {
    outline,
    row: (i) => Math.floor(i / ACROSS),
    // Every other row runs back
    column(i) {
      return this.row(i) % 2 ? ACROSS - 1 - (i % ACROSS) : i % ACROSS
    },
    // Where the path goes from here
    way(i) {
      if (i === this.books.length - 1) return ''
      if (this.row(i + 1) !== this.row(i)) return 'to-down'
      return this.row(i) % 2 ? 'to-left' : 'to-right'
    }
  }
}
</script>
