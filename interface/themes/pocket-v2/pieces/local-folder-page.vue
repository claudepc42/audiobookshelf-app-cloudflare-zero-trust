<template>
  <div class="p2-page p2-page-dark">
    <p v-if="facts.loading" class="p2-note p2-note-big">{{ $strings.MessageLoading }}</p>
    <template v-else>
      <header class="p2-headline p2-headline-small">
        <h1>{{ $strings.LabelFolder }}: {{ facts.name }}</h1>
        <button v-if="!facts.ownStorage" type="button" class="p2-ib" :aria-label="$strings.LabelMore" @click="more = true"><px-icon n="dots" /></button>
      </header>
      <p class="p2-sub-line">{{ $strings.LabelMediaType }}: {{ facts.kind }}</p>
      <h2 class="p2-inside">{{ $strings.HeaderLocalLibraryItems }} ({{ facts.items.length }})</h2>
      <px-carts v-if="facts.items.length" :items="facts.items" @open="act.open($event)" />
      <p v-else class="p2-note p2-note-big">Nothing in it yet</p>
    </template>
    <px-window own :open="more" :title="facts.name" @close="more = false"><px-pick :options="[{ id: 'remove', name: $strings.ButtonRemove, icon: 'trash' }]" @pick="(more = false), act.remove()" /></px-window>
  </div>
</template>

<script>
import PxCarts from '../ui/Carts.vue'
import PxIcon from '../ui/Icon.vue'
import PxPick from '../ui/Pick.vue'
import PxWindow from '../ui/Window.vue'

export default { components: { PxCarts, PxIcon, PxPick, PxWindow }, props: ['facts', 'act', 'options'], data: () => ({ more: false }) }
</script>
