<template>
  <!-- A day or a time of day. A tap opens the phone's own calendar or clock, which lies in here where nobody sees it -->
  <label class="p2-native">
    <span>{{ text }}</span><px-icon :n="kind === 'time' ? 'clock' : 'calendar'" :s="20" />
    <input :type="kind" :value="value" :max="max || null" :disabled="off" :aria-label="name" @click="open" @change="$event.target.value && $emit('pick', $event.target.value)" />
  </label>
</template>

<script>
import PxIcon from './Icon.vue'

export default {
  name: 'PxNative',
  components: { PxIcon },
  // kind: date or time. value: a day such as 2026-12-25, or a time such as 22:00. text: the same as people say it
  props: { kind: { type: String, default: 'date' }, name: { type: String, default: '' }, value: { type: String, default: '' }, text: { type: String, default: '' }, max: { type: String, default: '' }, off: Boolean },
  methods: {
    // A phone does it by itself. In a browser only a small symbol would, and that can't be seen here
    open({ target }) {
      try {
        target.showPicker?.()
      } catch {}
    }
  }
}
</script>
