<template>
  <div class="p2-page p2-page-dark">
    <p v-if="facts.loading" class="p2-note p2-note-big">{{ $strings.MessageLoading }}</p>
    <template v-else>
      <h1 class="p2-total"><b>{{ $strings.HeaderDownloads }} ({{ facts.items.length }})</b><small v-if="facts.items.length">{{ $strings.LabelTotalSize }}: {{ size(facts.size) }}</small></h1>
      <px-carts v-if="facts.items.length" :items="facts.items" @open="act.open($event)" />
    </template>
  </div>
</template>

<script>
import PxCarts from '../ui/Carts.vue'
import { size } from '../words'

export default { components: { PxCarts }, props: ['facts', 'act', 'options'], methods: { size } }
</script>
