<template>
  <px-window :open="facts.open" title="What's wrong?" @close="act.close()">
    <template #top><p class="pk-note">{{ facts.title }}</p></template>
    <p v-if="facts.status === 'sent'" class="pk-note pk-note-big">Sent. Thank you!</p>
    <px-pick :options="reasons" @pick="act.pick($event)" />
    <div class="pk-win-top">
      <textarea class="pk-field" rows="3" :value="facts.note" placeholder="Anything to add?" aria-label="Note" @input="act.type($event.target.value)" />
      <div v-if="facts.status !== 'sent'" class="pk-row-of"><button type="button" class="pk-cmd on" :disabled="facts.status === 'sending'" @click="act.send()">{{ facts.status === 'sending' ? 'Sending...' : 'Send' }}</button><span v-if="facts.status === 'failed'">That did not work</span></div>
    </div>
  </px-window>
</template>

<script>
import PxPick from '../ui/Pick.vue'
import { REASONS } from '../ui/reasons'
import PxWindow from '../ui/Window.vue'

export default {
  components: { PxPick, PxWindow },
  props: ['facts', 'act', 'options'],
  computed: {
    reasons() {
      return this.facts.reasons.map((id) => ({ id, name: REASONS[id] || id, chosen: id === this.facts.reason }))
    }
  }
}
</script>
