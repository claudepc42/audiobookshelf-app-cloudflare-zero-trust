<template>
  <component :is="tag" :style="room">
    <slot v-for="item in near" :item="item" />
  </component>
</template>

<script>
/* A long list of cards, in a grid or in rows that wrap. Building hundreds of cards at once kept a page blank for up to a second each
   time it was opened.

     <ui-near-rows v-slot="{ item }" :items="authors" class="flex flex-wrap"><some-card :key="item.id" :author="item" /></ui-near-rows>

   When all cards have the same height, only those near the screen are there, and the room of the others stays empty. How many fit side
   by side and how far it is to the next row is measured on the first cards, so it works with any styles.

   `uneven`: the rows can have different heights. Then all cards are built, but a few at a time: those on screen first, the others
   once these have their pictures, or as soon as somebody scrolls. */
const AT_FIRST = 16
const ROWS_AHEAD = 3
const AT_A_TIME = 12
const PAUSE = 300

export default {
  props: {
    items: { type: Array, required: true },
    tag: { type: String, default: 'div' },
    uneven: Boolean
  },
  data() {
    return {
      columns: 1,
      rowHeight: 0, // with the gap to the next one. 0: not known yet
      from: 0,
      to: AT_FIRST
    }
  },
  computed: {
    near() {
      return this.items.slice(this.from, this.to)
    },
    room() {
      if (!this.rowHeight) return {}
      const rowsOf = (cards) => Math.ceil(cards / this.columns)
      const below = rowsOf(this.items.length) - rowsOf(Math.min(this.to, this.items.length))
      return { paddingTop: `${rowsOf(this.from) * this.rowHeight}px`, paddingBottom: `${below * this.rowHeight}px` }
    }
  },
  watch: {
    // Twice: a list that got a lot shorter, such as by a search, is only then as high as it should be
    items() {
      this.$nextTick(() => {
        this.look()
        this.$nextTick(this.look)
      })
    }
  },
  methods: {
    measure() {
      const cards = this.$el.children
      if (cards.length < 2) return
      const topOf = (card) => card.getBoundingClientRect().top
      const top = topOf(cards[0])
      let columns = 1
      while (columns < cards.length && Math.abs(topOf(cards[columns]) - top) < 1) columns++
      // All in one row, or not visible right now
      if (columns === cards.length) return
      this.columns = columns
      this.rowHeight = Math.round((topOf(cards[columns]) - top) * 64) / 64
    },
    buildOn(pause) {
      if (this.isBuilding || this.to >= this.items.length) return
      this.isBuilding = true
      setTimeout(
        () =>
          requestAnimationFrame(() => {
            this.isBuilding = false
            if (this._isDestroyed) return
            this.to += AT_A_TIME
            this.$nextTick(() => this.buildOn(0))
          }),
        pause
      )
    },
    look() {
      if (this._isDestroyed || !this.items.length) return
      if (this.uneven) {
        this.buildOn(PAUSE)
        return
      }
      this.measure()
      if (!this.rowHeight) {
        this.to = this.items.length
        return
      }
      const { top } = this.$el.getBoundingClientRect()
      const lastRow = Math.ceil(this.items.length / this.columns) - 1
      const first = Math.min(Math.max(Math.floor(-top / this.rowHeight) - ROWS_AHEAD, 0), lastRow)
      const end = Math.ceil((window.innerHeight - top) / this.rowHeight) + ROWS_AHEAD
      this.from = first * this.columns
      // Two rows at least, there has to be something to measure
      this.to = Math.max(end, first + 2) * this.columns
    },
    scrolled({ target }) {
      if (!target.contains(this.$el)) return
      const isEndClose = () => this.$el.getBoundingClientRect().bottom < window.innerHeight * 2
      if (this.uneven && this.to < this.items.length && isEndClose()) this.to += AT_A_TIME
      else this.look()
    }
  },
  mounted() {
    this.look()
    // Whatever it is in that scrolls
    document.addEventListener('scroll', this.scrolled, { capture: true, passive: true })
    window.addEventListener('resize', this.look)
  },
  beforeDestroy() {
    document.removeEventListener('scroll', this.scrolled, { capture: true })
    window.removeEventListener('resize', this.look)
  }
}
</script>
