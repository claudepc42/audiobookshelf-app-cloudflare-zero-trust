<template>
  <px-window :open="facts.open" at="full" :title="facts.title" @close="act.close()">
    <div class="p2-poster" :class="{ real }"><img v-if="facts.cover" v-saved-cover:full="facts.cover" :alt="facts.title" @load="coverLoaded" @error="coverFailed" /><px-icon v-else n="headphone" :s="120" /></div>
    <template #foot><ul class="p2-sets"><px-option :one="{ id: 'real', kind: 'switch', name: 'Its own colors', on: real }" @toggle="real = !real" /></ul></template>
  </px-window>
</template>

<script>
import { coverFailed, coverLoaded } from '@/interface/kit'
import PxIcon from '../ui/Icon.vue'
import PxOption from '../ui/Option.vue'
import PxWindow from '../ui/Window.vue'

export default { components: { PxIcon, PxOption, PxWindow }, props: ['facts', 'act', 'options'], data: () => ({ real: false }), methods: { coverFailed, coverLoaded } }
</script>
