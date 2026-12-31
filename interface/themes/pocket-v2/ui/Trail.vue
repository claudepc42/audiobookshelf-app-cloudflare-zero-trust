<template>
  <!-- A series as a path from book to book, back and forth. The little guy stands at the book you are in, and the cross makes him walk.
       The box on top always says where he is -->
  <div class="p2-path-page">
    <div class="p2-trail-pinned">
      <div class="p2-box p2-trail-here">
        <button type="button" @click="$emit('open', now.id)"><b>{{ now.number }} {{ now.title }}</b><small>{{ says }}</small></button>
        <button v-if="now.canPlay" type="button" class="p2-play" :aria-label="`${now.playing ? $strings.ButtonPause : $strings.ButtonPlay} ${now.title}`" @click="$emit('play', now.id)"><px-icon :n="now.playing ? 'pause-solid' : 'solid'" :s="26" /></button>
      </div>
    </div>
    <ol ref="trail" class="p2-trail">
      <li v-for="(book, i) in books" :key="book.id" :data-entry="book.id" class="p2-stop" :class="[way(i), { here: i === at, done: book.finished, broken: book.broken }]" :style="{ gridColumn: column(i) + 1, gridRow: row(i) + 1 }">
        <button type="button" :aria-label="`${book.number} ${book.title}`" @click="$emit('open', book.id)">
          <px-cover :src="book.cover" />
          <b>{{ book.number || i + 1 }}</b>
          <px-sprite v-if="book.finished" :rows="FLAG" :u="2" class="p2-stop-flag" />
          <span v-if="i === at" class="p2-stop-me"><px-sprite :rows="outline(me)" :u="2" class="p2-step-back" /><px-sprite :rows="me" :u="2" class="p2-step-front" /></span>
          <px-bar v-if="book.percent > 0 && !book.finished" :pct="book.percent" :n="8" />
        </button>
      </li>
    </ol>
  </div>
</template>

<script>
import { FLAG, outline } from '../sprites'
import { span } from '../words'
import { figureOf } from '../world/who'
import PxBar from './Bar.vue'
import PxCover from './Cover.vue'
import PxIcon from './Icon.vue'
import { pad } from './pad'
import PxSprite from './Sprite.vue'

const ACROSS = 4
const WAYS = { up: [0, -1, 'chevron-up'], down: [0, 1, 'chevron-down'], left: [-1, 0, 'chevron-left'], right: [1, 0, 'chevron-right'] }

export default {
  name: 'PxTrail',
  components: { PxBar, PxCover, PxIcon, PxSprite },
  props: { books: { type: Array, required: true } },
  // went: where he has walked to
  data: () => ({ FLAG, went: null, me: figureOf(1).icon }),
  computed: {
    // The book you are in, or else the first one you have not finished. When you are through with all of them, the last one
    home() {
      const started = this.books.findIndex((book) => book.percent > 0 && !book.finished)
      const next = started < 0 ? this.books.findIndex((book) => !book.finished) : started
      return next < 0 ? this.books.length - 1 : next
    },
    at() {
      const walked = this.books.findIndex(({ id }) => id === this.went)
      return walked < 0 ? this.home : walked
    },
    now() {
      return this.books[this.at]
    },
    says() {
      if (this.at === this.home && this.now.percent > 0 && !this.now.finished) return 'you are here'
      return this.now.finished ? 'CLEAR!' : this.now.seconds ? span(this.now.seconds) : ''
    },
    walk() {
      return Object.fromEntries(Object.entries(WAYS).map(([key, [across, along, icon]]) => [key, { icon, name: `Walk ${key}`, do: () => this.step(across, along) }]))
    }
  },
  mounted() {
    pad.walk = this.walk
  },
  beforeDestroy() {
    if (pad.walk === this.walk) pad.walk = null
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
    },
    // To the book next to him, above or below. The last row can be shorter: then to the closest one in it
    step(across, along) {
      const row = this.row(this.at) + along
      const column = this.column(this.at) + across
      if (column < 0 || column >= ACROSS) return
      const there = this.books.map((_, i) => i).filter((i) => this.row(i) === row)
      if (!there.length || (across && !there.some((i) => this.column(i) === column))) return
      const to = there.reduce((best, i) => (Math.abs(this.column(i) - column) < Math.abs(this.column(best) - column) ? i : best))
      this.went = this.books[to].id
      this.$nextTick(() => this.$refs.trail?.children[to]?.scrollIntoView({ block: 'center', behavior: 'smooth' }))
    }
  }
}
</script>
