<template>
  <div class="p2-home">
    <p v-if="facts.refreshing" class="p2-tick" aria-label="Refreshing"><i /></p>
    <div v-if="!facts.signedIn" class="p2-box p2-start">
      <p>No server yet</p>
      <px-word main :word="$strings.ButtonConnect" @click="act.connect()" />
    </div>
    <theme-part name="in-progress" />
    <theme-part name="recent-series" />
    <theme-part name="rate-finished" />
    <theme-part name="shelves" />
    <p v-if="facts.loading" class="p2-note p2-note-big">{{ $strings.MessageLoading }}</p>
    <p v-else-if="facts.empty && facts.signedIn" class="p2-note p2-note-big">Nothing here yet</p>
  </div>
</template>

<script>
import PxWord from '../ui/Word.vue'

export default { components: { PxWord }, props: ['facts', 'act', 'options'] }
</script>
