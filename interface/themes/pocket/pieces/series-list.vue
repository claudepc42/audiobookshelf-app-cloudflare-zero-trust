<template>
  <div class="pk-list">
    <ul class="pk-rows">
      <px-line v-for="one in facts.entries" :key="one.id" v-bind="line(one)" @open="act.open(one.id)" />
    </ul>
    <px-end :more="facts.entries.length < facts.total" :loading="facts.loading" :none="facts.entries.length ? '' : facts.offline ? 'No connection' : 'No series yet'" @more="act.more()" />
  </div>
</template>

<script>
import PxEnd from '../ui/End.vue'
import PxLine from '../ui/Line.vue'
import { count } from '../words'

export default {
  components: { PxEnd, PxLine },
  props: ['facts', 'act', 'options'],
  methods: {
    line: (one) => ({ id: one.id, covers: one.cover ? [one.cover] : one.covers, none: 'archive', title: one.name, sub: `${one.finished} of ${count(one.books, 'book')} finished`, pct: one.percent, done: one.percent >= 100, rating: one.rating?.average ? one.rating.average.toFixed(1) : '', badge: `x${one.books}` })
  }
}
</script>
