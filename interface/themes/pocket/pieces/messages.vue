<template>
  <div v-if="facts.messages.length" class="pk-says" aria-live="polite">
    <div v-for="message in facts.messages" :key="message.id" class="pk-box pk-say">
      <button type="button" class="pk-say-text" aria-label="Dismiss" @click="act.dismiss(message.id)"><b v-if="sign(message.kind)">{{ sign(message.kind) }}</b><span>{{ message.text }}</span></button>
      <button v-if="message.button" type="button" class="pk-cmd on" @click="act.press(message.id)">{{ message.button }}</button>
    </div>
  </div>
</template>

<script>
export default {
  props: ['facts', 'act', 'options'],
  methods: { sign: (kind) => ({ error: '!', warning: '!', success: '✓' })[kind] || '' }
}
</script>
