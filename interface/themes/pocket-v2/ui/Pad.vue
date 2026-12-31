<template>
  <!-- The hardware: a cross, two round buttons and two small ones. Each is { do, name, text, icon, label } or nothing. rubbers: keys
       that are only there when the phone lies on its side, because the display has no room for them -->
  <div class="p2-pad">
    <div v-if="rubbers" class="p2-rubbers">
      <button v-for="one in rubbers" :key="one.name" type="button" @click="one.do()"><i><b v-if="one.text">{{ one.text }}</b><px-icon v-else :n="one.icon" :s="22" /></i><small>{{ one.name }}</small></button>
    </div>
    <div class="p2-dpad">
      <i class="p2-dpad-v" /><i class="p2-dpad-h" /><u />
      <button v-for="at in ['up', 'left', 'right', 'down']" :key="at" type="button" class="p2-arm" :class="`p2-arm-${at}`" :disabled="!can(at)" :aria-label="nameOf(at)" @click="press(at)">
        <px-icon v-if="get(at).icon" :n="get(at).icon" :s="20" /><span v-else>{{ get(at).text }}</span>
      </button>
    </div>
    <div class="p2-ab">
      <div v-for="at in ['b', 'a']" :key="at" class="p2-key">
        <button type="button" class="p2-round" :disabled="!can(at)" :aria-label="nameOf(at)" @click="press(at)"><px-icon v-if="get(at).icon" :n="get(at).icon" :s="at === 'a' ? 32 : 27" /></button>
        <small>{{ at.toUpperCase() }} &nbsp;{{ get(at).label }}</small>
      </div>
    </div>
    <div class="p2-pills">
      <button v-for="at in ['select', 'start']" :key="at" type="button" class="p2-pill" :disabled="!can(at)" :aria-label="nameOf(at)" @click="press(at)"><i /><small>{{ get(at).label }}</small></button>
    </div>
    <div class="p2-speaker"><i v-for="n in 5" :key="n" /></div>
  </div>
</template>

<script>
import PxIcon from './Icon.vue'
import { windows } from './windows'

export default {
  name: 'PxPad',
  components: { PxIcon },
  props: { keys: { type: Object, required: true }, rubbers: { type: Array, default: null } },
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
