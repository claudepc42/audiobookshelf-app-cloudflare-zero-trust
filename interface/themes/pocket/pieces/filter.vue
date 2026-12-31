<template>
  <px-window :open="facts.open" :title="kind ? kind.name : 'Show only'" @close="act.close()">
    <template #top>
      <div v-if="facts.kind" class="pk-chips">
        <button type="button" class="pk-cmd" @click="act.allKinds()">Back</button>
        <button v-for="one in facts.kinds" :key="one.id" type="button" class="pk-cmd" :class="{ on: one.id === facts.kind }" :data-entry="one.id" @click="act.pickKind(one.id)">{{ one.name }}</button>
      </div>
      <button v-if="facts.filtered" type="button" class="pk-more" @click="act.clear()">Show all again</button>
    </template>
    <px-pick v-if="facts.kind && facts.choices.length" key="choices" :options="facts.choices" @pick="act.pick($event)" />
    <p v-else-if="facts.kind" class="pk-note">Nothing to pick here</p>
    <px-pick v-else key="kinds" :options="facts.kinds" @pick="act.pickKind($event)" />
  </px-window>
</template>

<script>
import PxPick from '../ui/Pick.vue'
import PxWindow from '../ui/Window.vue'

export default {
  components: { PxPick, PxWindow },
  props: ['facts', 'act', 'options'],
  computed: {
    kind() {
      return this.facts.kinds.find(({ id }) => id === this.facts.kind)
    }
  }
}
</script>
