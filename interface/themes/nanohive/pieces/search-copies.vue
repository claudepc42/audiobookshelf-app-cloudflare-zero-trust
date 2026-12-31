<template>
  <!-- NH source: multi-library "copies" chips (enhancements.js:4121-4125) —
       one small chip per library the match was found in, each linking to
       that specific copy, instead of one full duplicate row per library. -->
  <span v-if="facts.copies.length" class="nh-search-lib-chips">
    <template v-for="copy in facts.copies">
      <nuxt-link v-if="copy.path" :key="copy.id" :to="copy.path" class="nh-search-lib-badge">{{ copy.library }}</nuxt-link>
      <span v-else :key="copy.id" class="nh-search-lib-badge" @click.stop="act.open(copy.id)">{{ copy.library }}</span>
    </template>
  </span>
  <span v-else class="nh-search-lib-badge">{{ facts.library }}</span>
</template>

<script>
export default {
  props: {
    facts: { type: Object, required: true },
    act: { type: Object, required: true }
  }
}
</script>

<style>
.nh-search-lib-badge {
  position: absolute;
  top: 2px;
  right: 4px;
  font-size: 0.65rem;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  color: var(--nh-muted-2, #9a9085);
  pointer-events: none;
}
/* Multi-library "copies" chip row (cross-library search dedup) — each chip
   is individually clickable to its own library's copy, unlike the single
   non-interactive badge above. */
.nh-search-lib-chips {
  position: absolute;
  top: 2px;
  right: 4px;
  display: flex;
  gap: 4px;
}
.nh-search-lib-chips .nh-search-lib-badge {
  position: static;
  pointer-events: auto;
  cursor: pointer;
  text-decoration: none;
}
.nh-search-lib-chips .nh-search-lib-badge:hover {
  background: rgba(255, 255, 255, 0.18);
}
</style>
