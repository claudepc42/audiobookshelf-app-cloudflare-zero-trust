<template>
  <!-- The hardware: a cross, two round buttons and two small ones. Each is { do, name, text, icon, label } or nothing -->
  <div class="pk-pad">
    <div class="pk-dpad">
      <i class="pk-dpad-v" /><i class="pk-dpad-h" /><u />
      <button v-for="at in ['up', 'left', 'right', 'down']" :key="at" type="button" class="pk-arm" :class="`pk-arm-${at}`" :disabled="!can(at)" :aria-label="nameOf(at)" @click="press(at)">
        <px-icon v-if="get(at).icon" :n="get(at).icon" :s="20" /><span v-else>{{ get(at).text }}</span>
      </button>
    </div>
    <div class="pk-ab">
      <div v-for="at in ['b', 'a']" :key="at" class="pk-key">
        <button type="button" class="pk-round" :disabled="!can(at)" :aria-label="nameOf(at)" @click="press(at)"><px-icon v-if="get(at).icon" :n="get(at).icon" :s="at === 'a' ? 32 : 27" /></button>
        <small>{{ at.toUpperCase() }} &nbsp;{{ get(at).label }}</small>
      </div>
    </div>
    <div class="pk-pills">
      <button v-for="at in ['select', 'start']" :key="at" type="button" class="pk-pill" :disabled="!can(at)" :aria-label="nameOf(at)" @click="press(at)"><i /><small>{{ get(at).label }}</small></button>
    </div>
    <div class="pk-speaker"><i v-for="n in 5" :key="n" /></div>
  </div>
</template>

<script>
import PxIcon from './Icon.vue'
import { windows } from './windows'

export default {
  name: 'PxPad',
  components: { PxIcon },
  props: { keys: { type: Object, required: true } },
  computed: {
    // An open window has B to itself
    top() {
      return windows.open[windows.open.length - 1]
    }
  },
  methods: {
    get(at) {
      if (at === 'b' && this.top) return { icon: 'close', label: 'Close', do: this.top.shut }
      return this.keys[at] || {}
    },
    can(at) {
      return !!this.get(at).do
    },
    nameOf(at) {
      return this.get(at).name || this.get(at).label || at
    },
    press(at) {
      this.get(at).do?.()
    }
  }
}
</script>
