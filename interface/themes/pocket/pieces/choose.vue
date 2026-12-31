<template>
  <px-window :open="facts.open" :title="facts.title || 'Pick one'" @close="act.close()"><px-pick :options="facts.options" @pick="act.pick($event)" /></px-window>
</template>

<script>
import PxPick from '../ui/Pick.vue'
import PxWindow from '../ui/Window.vue'

export default { components: { PxPick, PxWindow }, props: ['facts', 'act', 'options'] }
</script>
