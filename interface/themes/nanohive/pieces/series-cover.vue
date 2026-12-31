<template>
  <!-- NH source: nhSeriesCardCovers() (enhancements.js:4382-...) — an admin-uploaded cover in place of the stacked ones -->
  <div class="w-full h-full bg-cover bg-center" :style="{ backgroundImage: `url(${facts.cover})` }" />
</template>

<script>
export default {
  props: {
    facts: { type: Object, required: true }
  }
}
</script>
