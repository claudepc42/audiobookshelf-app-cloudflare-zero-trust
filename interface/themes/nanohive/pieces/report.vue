<template>
  <!-- NH source: nhReportLink() (book-details.js:886-913) — fallback standalone link form (NH's preferred
       form injects into the 3-dot menu; not attempted here since it targets ABS's own web-client menu) -->
  <button id="nh-rp-link" type="button" @click="act.open">
    <span class="material-symbols">flag</span>
    {{ words.menu }}
  </button>
</template>

<script>
import { reportWords } from '../words'

export default {
  props: {
    act: { type: Object, required: true }
  },
  computed: {
    words() {
      return reportWords(this.$languageCodes?.current)
    }
  }
}
</script>
