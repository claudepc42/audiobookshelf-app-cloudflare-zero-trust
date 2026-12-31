<template>
  <div v-if="facts.open" id="nh-rp-modal" @click.self="act.close">
    <div class="nh-rt-modal-bg" @click="act.close"></div>
    <div class="nh-rt-modal-box">
      <div class="nh-rt-modal-head">
        <span>{{ words.title }}</span>
        <button type="button" class="nh-rt-modal-x" @click="act.close">×</button>
      </div>
      <p class="nh-rp-book">{{ facts.title }}</p>
      <p class="nh-rp-lbl">{{ words.what }}</p>
      <div class="nh-rp-reasons" role="radiogroup" :aria-label="words.what">
        <label v-for="reason in facts.reasons" :key="reason" class="nh-rp-reason" :for="`nh-rp-r-${reason}`">
          <input :id="`nh-rp-r-${reason}`" type="radio" name="nh-rp-reason" :value="reason" :checked="reason === facts.reason" @change="act.pick(reason)" />
          <span>{{ words[reason] }}</span>
        </label>
      </div>
      <textarea id="nh-rp-note" :value="facts.note" maxlength="600" :placeholder="words.note" @input="act.type($event.target.value)"></textarea>
      <div class="nh-rt-actions">
        <button type="button" class="nh-rt-btn" :disabled="busy" @click="act.send">{{ words.send }}</button>
        <span class="nh-rt-status">{{ statusText }}</span>
      </div>
    </div>
  </div>
</template>

<script>
import { reportWords } from '../words'

export default {
  props: {
    facts: { type: Object, required: true },
    act: { type: Object, required: true }
  },
  computed: {
    words() {
      return reportWords(this.$languageCodes?.current)
    },
    busy() {
      return ['sending', 'sent'].includes(this.facts.status)
    },
    statusText() {
      return { sending: '…', sent: this.words.sent, failed: this.words.fail }[this.facts.status] || ''
    }
  }
}
</script>
