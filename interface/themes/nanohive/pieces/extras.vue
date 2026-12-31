<template>
  <div class="theme-wrap">
    <tuner v-if="extras.tuner" :options="options" @close="extras.tuner = false" />
    <device-note v-model="extras.warning" />
  </div>
</template>

<script>
import { extras } from '../extras'
import DeviceNote from '../DeviceNote.vue'
import Tuner from '../Tuner.vue'

export default {
  components: { DeviceNote, Tuner },
  props: {
    options: { type: Object, required: true }
  },
  data: () => ({ extras })
}
</script>
