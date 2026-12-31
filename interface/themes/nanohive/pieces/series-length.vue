<template>
  <!-- NH source: core.js [cy-id="seriesLengthMarker"] (lines 381-382) — frosted
       white pill, bottom-left, showing the book count. -->
  <div class="nh-series-length-marker absolute z-20">
    <p>{{ facts.total }}</p>
  </div>
</template>

<script>
export default {
  props: {
    facts: { type: Object, required: true }
  }
}
</script>
