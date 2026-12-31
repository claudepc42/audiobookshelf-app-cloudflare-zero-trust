<template>
  <div v-if="facts.series.length" id="nh-recent-series-row">
    <h2 class="nh-rs-heading">{{ $strings.LabelRecentSeries }}</h2>
    <div class="nh-rs-scroll">
      <div v-for="s in facts.series" :key="s.id" class="nh-rs-card" @click="act.open(s.id)">
        <div class="nh-rs-covers">
          <div v-for="(cover, i) in s.covers" :key="i" :class="['nh-rs-cover', `c${i + 1}`]">
            <i class="nh-rs-bg" v-saved-cover.bg="cover" />
            <i class="nh-rs-fg" v-saved-cover.bg="cover" />
          </div>
          <div class="nh-rs-count">{{ s.count }}</div>
        </div>
        <p class="nh-rs-name">{{ s.name }}</p>
      </div>
    </div>
  </div>
</template>

<script>
// NH source: enhancements.js section 10 "CUSTOM EXPANDED RECENT SERIES SHELF" (renderRecentSeriesInner,
// lines 1686-1948): a horizontal-scroll row of triple-stacked-cover cards.
export default {
  props: {
    facts: { type: Object, required: true },
    act: { type: Object, required: true }
  }
}
</script>
