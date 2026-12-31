<template>
  <px-card v-bind="card" @open="act.open()" />
</template>

<script>
import PxCard from '../ui/Card.vue'

export default {
  components: { PxCard },
  props: ['facts', 'act', 'options'],
  computed: {
    card() {
      const { facts } = this
      return { covers: facts.cover ? [facts.cover] : facts.covers, none: 'archive', title: facts.name, sub: `${facts.finished} of ${facts.books} finished`, badge: facts.percent >= 100 ? 'CLEAR!' : `x${facts.books}`, pct: facts.percent, text: facts.showText }
    }
  }
}
</script>
