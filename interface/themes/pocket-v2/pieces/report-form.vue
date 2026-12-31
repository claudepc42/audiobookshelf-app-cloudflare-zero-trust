<template>
  <px-window :open="facts.open" title="What's wrong?" @close="act.close()">
    <template #top><p class="p2-note">{{ facts.title }}</p></template>
    <p v-if="facts.status === 'sent'" class="p2-note p2-note-big">Sent. Thank you!</p>
    <px-pick :options="reasons" @pick="act.pick($event)" />
    <div class="p2-win-top">
      <textarea class="p2-field" rows="3" :value="facts.note" placeholder="Anything to add?" aria-label="Note" @input="act.type($event.target.value)" />
      <div v-if="facts.status !== 'sent'" class="p2-btns p2-btns-form"><px-button :word="facts.status === 'sending' ? 'Sending...' : 'Send'" :all="['Sending...', 'Send']" :disabled="facts.status === 'sending'" @click="act.send()" /><span v-if="facts.status === 'failed'">That did not work</span></div>
    </div>
  </px-window>
</template>

<script>
import PxButton from '../ui/Button.vue'
import PxPick from '../ui/Pick.vue'
import { REASONS } from '../ui/reasons'
import PxWindow from '../ui/Window.vue'

export default {
  components: { PxButton, PxPick, PxWindow },
  props: ['facts', 'act', 'options'],
  computed: {
    reasons() {
      return this.facts.reasons.map((id) => ({ id, name: REASONS[id] || id, chosen: id === this.facts.reason }))
    }
  }
}
</script>
