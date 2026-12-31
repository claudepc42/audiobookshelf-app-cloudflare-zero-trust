<template>
  <px-window :open="facts.open" title="Speed" @close="act.close()">
    <template #top>
      <div class="pk-dial"><button type="button" class="pk-cmd" :disabled="!facts.canSlower" aria-label="Slower" @click="act.slower()">-</button><b>{{ facts.speed }}x</b><button type="button" class="pk-cmd" :disabled="!facts.canFaster" aria-label="Faster" @click="act.faster()">+</button></div>
    </template>
    <px-pick :options="speeds" @pick="act.pick($event)" />
  </px-window>
</template>

<script>
import PxPick from '../ui/Pick.vue'
import PxWindow from '../ui/Window.vue'

export default {
  components: { PxPick, PxWindow },
  props: ['facts', 'act', 'options'],
  computed: {
    speeds() {
      return this.facts.choices.map((choice) => ({ ...choice, name: `${choice.id}x` }))
    }
  }
}
</script>
