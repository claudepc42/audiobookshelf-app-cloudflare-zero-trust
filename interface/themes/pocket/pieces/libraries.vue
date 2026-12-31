<template>
  <px-window :open="facts.open" title="Libraries" @close="act.close()"><px-pick :options="libraries" @pick="act.pick($event)" /></px-window>
</template>

<script>
import PxPick from '../ui/Pick.vue'
import PxWindow from '../ui/Window.vue'

export default {
  components: { PxPick, PxWindow },
  props: ['facts', 'act', 'options'],
  computed: {
    libraries() {
      return this.facts.libraries.map((library) => ({ ...library, note: library.podcasts ? 'podcasts' : '' }))
    }
  }
}
</script>
