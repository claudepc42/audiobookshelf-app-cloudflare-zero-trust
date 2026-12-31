<template>
  <div v-if="facts.messages.length" class="p2-says" aria-live="polite">
    <div v-for="message in facts.messages" :key="message.id" class="p2-box p2-say">
      <button type="button" class="p2-say-text" aria-label="Dismiss" @click="act.dismiss(message.id)"><px-icon v-if="message.kind === 'success'" n="check" :s="26" /><b v-else-if="message.kind !== 'info'">!</b><span>{{ message.text }}</span></button>
      <px-button v-if="message.button" small :word="message.button" @click="act.press(message.id)" />
    </div>
  </div>
</template>

<script>
import PxButton from '../ui/Button.vue'
import PxIcon from '../ui/Icon.vue'

export default { components: { PxButton, PxIcon }, props: ['facts', 'act', 'options'] }
</script>
