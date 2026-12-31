<template>
  <!-- A question as well, so it has the words with corners. Neither of the two is the right one: no arrow -->
  <px-window :open="facts.open" :title="$strings.HeaderServerPosition" at="bottom" @close="act.close()">
    <div class="p2-where-on">
      <p>{{ $getString(facts.here < facts.server ? 'MessageYouAreBehindServer' : 'MessageYouAreAheadServer', [span(Math.abs(facts.here - facts.server))]) }}</p>
      <p v-if="facts.serverSince">{{ $getString('MessageServerUpdatedAgo', [$dateDistanceFromNow(facts.serverSince)]) }}</p>
      <px-word :word="$getString('ButtonUseServerPositionAt', [clock(facts.server)])" @click="act.useServer()" />
      <px-word :word="$getString('ButtonKeepMyPositionAt', [clock(facts.here)])" @click="act.keepMine()" />
    </div>
  </px-window>
</template>

<script>
import PxWindow from '../ui/Window.vue'
import PxWord from '../ui/Word.vue'
import { clock, span } from '../words'

export default { components: { PxWindow, PxWord }, props: ['facts', 'act', 'options'], methods: { clock, span } }
</script>
