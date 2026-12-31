<template>
  <px-card v-bind="card" @open="act.open()" @play="act.play()" />
</template>

<script>
import PxCard from '../ui/Card.vue'
import { bookItem } from '../ui/items'
import { sortedText } from '../words'

export default {
  components: { PxCard },
  props: ['facts', 'act', 'options'],
  computed: {
    card() {
      const { facts } = this
      return { ...bookItem(facts), id: undefined, done: undefined, sub: sortedText(facts, true) || bookItem(facts).sub, text: facts.showText }
    }
  }
}
</script>
