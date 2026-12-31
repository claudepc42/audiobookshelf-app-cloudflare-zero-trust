<template>
  <div class="p2-shelves">
    <section v-for="shelf in facts.shelves" :key="shelf.id">
      <h2 class="p2-h">{{ shelf.name }}</h2>
      <px-reel :items="itemsOf(shelf)" @open="open(shelf, $event)" @play="act.play($event)" />
    </section>
  </div>
</template>

<script>
import PxReel from '../ui/Reel.vue'
import { bookItem } from '../ui/items'

export default {
  components: { PxReel },
  props: ['facts', 'act', 'options'],
  methods: {
    itemsOf(shelf) {
      const on = (list) => list.filter((one) => one.shelf === shelf.id)
      if (shelf.kind === 'series') return on(this.facts.series).map((one) => ({ id: one.id, covers: one.cover ? [one.cover] : one.covers, title: one.name, sub: `${one.finished} of ${one.books} finished`, badge: `x${one.books}`, pct: one.percent, done: one.percent >= 100 }))
      if (shelf.kind === 'author') return on(this.facts.authors).map((one) => ({ id: one.id, covers: one.photo ? [one.photo] : [], title: one.name, sub: '', badge: `x${one.books}`, pct: 0, none: 'user' }))
      return on(this.facts.books).map(bookItem)
    },
    open(shelf, id) {
      this.act[{ series: 'openSeries', author: 'openAuthor' }[shelf.kind] || 'open'](id)
    }
  }
}
</script>
