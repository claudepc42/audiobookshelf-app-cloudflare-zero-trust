<template>
  <px-line :id="one.id" :covers="one.cover ? [one.cover] : []" :number="number" :title="one.title" :sub="one.author" :note="one.seconds ? span(one.seconds) : ''" :pct="one.percent" :done="one.finished" :here="one.playing" :can-play="one.canPlay" :playing="one.playing" :starting="one.starting" @open="$emit('open')" @play="$emit('play')">
    <template #marks><px-icon v-if="one.downloaded" n="download" :s="20" /></template>
    <button v-if="one.hasMenu" type="button" class="pk-ib" aria-label="More" @click="$emit('more')"><px-icon n="more-horizontal" /></button>
  </px-line>
</template>

<script>
import { span } from '../words'
import PxIcon from './Icon.vue'
import PxLine from './Line.vue'

export default { name: 'PxEntry', components: { PxIcon, PxLine }, props: { one: { type: Object, required: true }, number: { type: String, default: '' } }, methods: { span } }
</script>
