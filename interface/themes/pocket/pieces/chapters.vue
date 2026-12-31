<template>
  <px-window :open="facts.open" :title="`Chapters ${facts.chapters.length}`" @close="act.close()"><px-pick ref="list" :options="chapters" @pick="act.go($event)" /></px-window>
</template>

<script>
import PxPick from '../ui/Pick.vue'
import PxWindow from '../ui/Window.vue'
import { clock } from '../words'

export default {
  components: { PxPick, PxWindow },
  props: ['facts', 'act', 'options'],
  computed: {
    chapters() {
      return this.facts.chapters.map((one) => ({ id: one.id, name: one.title, chosen: one.here, note: clock(one.seconds / this.facts.speed) }))
    }
  },
  watch: {
    // It opens where you are
    'facts.open'(open) {
      if (open) this.$nextTick(() => this.$refs.list?.$el.querySelector('.on')?.scrollIntoView({ block: 'center' }))
    }
  }
}
</script>
