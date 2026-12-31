<template>
  <!-- NH source: nhSeriesBooksAvg() math applied to card badges (enhancements.js:5818-5825) -->
  <div v-if="facts.place === 'series'" class="nh-card-rating">
    <span v-nh-star-nudge class="nh-cr-stars">
      <span>★★★★★</span>
      <span class="nh-cr-fill" :style="{ width: fillOf(facts.average) + '%' }">★★★★★</span>
    </span>
    <span class="nh-cr-num">{{ average }}</span>
  </div>
  <!-- NH source: nh-gs-stars badge in global search rows (enhancements.js:4115-4119) -->
  <span v-else-if="facts.place === 'search'" class="nh-search-rating">
    <span class="nh-cr-stars">
      <span>★★★★★</span>
      <span class="nh-cr-fill" :style="{ width: fillOf(facts.average) + '%' }">★★★★★</span>
    </span>
    <span class="nh-cr-n">({{ facts.count }})</span>
  </span>
  <!-- NH source: nhCrPaint (enhancements.js:5758-5804), card rating badge -->
  <div v-else class="nh-card-rating">
    <span class="nh-cr-stars">
      <span>★★★★★</span>
      <span class="nh-cr-fill" :style="{ width: fillOf(facts.average) + '%' }">★★★★★</span>
    </span>
    <span class="nh-cr-num">{{ average }}</span>
    <span class="nh-cr-n">({{ facts.count }})</span>
  </div>
</template>

<script>
import { fillOf } from '@/interface/kit/stars'

export default {
  props: {
    facts: { type: Object, required: true }
  },
  computed: {
    average() {
      return Number(this.facts.average.toFixed(1))
    }
  },
  methods: { fillOf }
}
</script>
