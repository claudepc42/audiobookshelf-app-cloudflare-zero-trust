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
      return { covers: facts.photo ? [facts.photo] : [], none: 'user', title: facts.name, badge: `x${facts.books}`, text: facts.showText }
    }
  }
}
</script>
