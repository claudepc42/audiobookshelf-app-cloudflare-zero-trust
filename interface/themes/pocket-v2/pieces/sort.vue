<template>
  <px-window :open="facts.open" title="Sort by" @close="act.close()"><px-pick :options="ways" @pick="act.pick($event)" /></px-window>
</template>

<script>
import PxPick from '../ui/Pick.vue'
import PxWindow from '../ui/Window.vue'

export default {
  components: { PxPick, PxWindow },
  props: ['facts', 'act', 'options'],
  computed: {
    ways() {
      return this.facts.ways.map((way) => ({ ...way, icon: way.chosen ? (this.facts.descending ? 'arrow-down' : 'arrow-up') : '' }))
    }
  }
}
</script>
