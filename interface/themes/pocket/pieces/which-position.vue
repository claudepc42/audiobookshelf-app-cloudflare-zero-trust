<template>
  <px-window :open="facts.open" title="Where do you want to go on?" at="bottom" @close="act.close()">
    <ul class="pk-picks">
      <li><button type="button" class="pk-pick pk-pick-two" @click="act.useServer()"><span class="pk-pick-name">On your server</span><small>{{ clock(facts.server) }}</small><em v-if="facts.serverSince">{{ day(facts.serverSince) }}</em></button></li>
      <li><button type="button" class="pk-pick" @click="act.keepMine()"><span class="pk-pick-name">On this phone</span><small>{{ clock(facts.here) }}</small></button></li>
    </ul>
  </px-window>
</template>

<script>
import PxWindow from '../ui/Window.vue'
import { clock, day } from '../words'

export default { components: { PxWindow }, props: ['facts', 'act', 'options'], methods: { clock, day } }
</script>
