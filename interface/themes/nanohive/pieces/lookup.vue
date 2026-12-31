<template>
  <!-- NH source: NH_BOOK_SITES / injectBookSites() (enhancements.js:3118-3253), values ported exactly -->
  <span class="nh-bs-row flex items-center mx-1">
    <a v-for="site in facts.sites" :key="site.id" :href="site.url" target="_blank" rel="noopener noreferrer" :title="`Find on ${site.name}`" class="nh-bs-btn flex items-center justify-center">
      <span v-if="site.logo" class="nh-bs-logo" :style="{ '--nh-bs-logo': `url(${site.logo})` }" />
      <span v-else class="nh-bs-letter">{{ site.letter }}</span>
    </a>
  </span>
</template>

<script>
export default {
  props: {
    facts: { type: Object, required: true }
  }
}
</script>
