<template>
  <px-window :open="facts.open" title="Speed" @close="act.close()">
    <template #top>
      <div class="p2-dial"><px-step :off="!facts.canSlower" aria-label="Slower" @step="act.slower()">-</px-step><b>{{ facts.speed }}x</b><px-step :off="!facts.canFaster" aria-label="Faster" @step="act.faster()">+</px-step></div>
    </template>
    <px-pick :options="speeds" @pick="act.pick($event)" />
  </px-window>
</template>

<script>
import PxPick from '../ui/Pick.vue'
import PxStep from '../ui/Step.vue'
import PxWindow from '../ui/Window.vue'

export default {
  components: { PxPick, PxStep, PxWindow },
  props: ['facts', 'act', 'options'],
  computed: {
    speeds() {
      return this.facts.choices.map((choice) => ({ ...choice, name: `${choice.id}x` }))
    }
  }
}
</script>
