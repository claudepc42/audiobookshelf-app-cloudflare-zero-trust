<template>
  <!-- NH source: book-details.js #nh-finished-badge (lines 109-123) -->
  <div v-if="facts.place === 'page'" id="nh-item-finished-badge" class="absolute z-10 flex items-center justify-center">
    <span class="material-symbols" :style="options.finishedBadgeUsesAccent ? { color: 'var(--nh-amber)', textShadow: '0 0 10px var(--nh-amber-shadow)' } : {}">check</span>
  </div>
  <!-- NH source: core.js lines 335-348 — finished books get a frosted checkmark
       badge instead of a full-width progress bar, which carries no information
       once a book is done. -->
  <div v-else class="nh-finished-badge absolute z-10 flex items-center justify-center">
    <span class="material-symbols" :style="options.finishedBadgeUsesAccent ? { color: 'var(--nh-amber)' } : {}">check</span>
  </div>
</template>

<script>
export default {
  props: {
    facts: { type: Object, required: true },
    options: { type: Object, required: true }
  }
}
</script>
