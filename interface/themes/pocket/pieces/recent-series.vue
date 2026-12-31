<template>
  <section v-if="facts.series.length">
    <h2 class="pk-h">Recent series</h2>
    <px-reel :items="items" @open="act.open($event)" />
  </section>
</template>

<script>
import PxReel from '../ui/Reel.vue'
import { count } from '../words'

export default {
  components: { PxReel },
  props: ['facts', 'act', 'options'],
  computed: {
    items() {
      return this.facts.series.map((one) => ({ id: one.id, covers: one.covers, title: one.name, sub: count(one.count, 'book'), badge: `x${one.count}`, pct: 0 }))
    }
  }
}
</script>
