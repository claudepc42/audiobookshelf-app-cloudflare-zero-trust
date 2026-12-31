<template>
  <px-window :open="facts.open" :title="kind ? kind.name : 'Show only'" @close="act.close()">
    <template #top>
      <div v-if="facts.filtered" class="p2-btns p2-btns-top"><px-button wide small line word="Show all again" @click="act.clear()" /></div>
      <!-- To push sideways. The group you are in is dark -->
      <div v-if="facts.kind" class="p2-chips">
        <px-button small line icon="chevron-left" :word="$strings.ButtonBack" @click="act.allKinds()" />
        <px-button v-for="one in facts.kinds" :key="one.id" small :line="one.id !== facts.kind" :word="one.name" :data-entry="one.id" @click="act.pickKind(one.id)" />
      </div>
    </template>
    <px-pick v-if="facts.kind && facts.choices.length" key="choices" :options="facts.choices" @pick="act.pick($event)" />
    <p v-else-if="facts.kind" class="p2-note">Nothing to pick here</p>
    <px-pick v-else key="kinds" :options="facts.kinds" @pick="act.pickKind($event)" />
  </px-window>
</template>

<script>
import PxButton from '../ui/Button.vue'
import PxPick from '../ui/Pick.vue'
import PxWindow from '../ui/Window.vue'

export default {
  components: { PxButton, PxPick, PxWindow },
  props: ['facts', 'act', 'options'],
  computed: {
    kind() {
      return this.facts.kinds.find(({ id }) => id === this.facts.kind)
    }
  }
}
</script>
