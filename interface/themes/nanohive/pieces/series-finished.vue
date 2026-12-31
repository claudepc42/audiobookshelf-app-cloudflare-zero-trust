<template>
  <!-- NH source: nhSpPaint() (enhancements.js:6222-6244) — tick for fully
       finished, a ring filled to the finished fraction otherwise; two
       distinct shapes (not just two colors) so the states read apart for
       colorblind viewers too. Finished-only, same as the progress bar
       — merely started marks neither. -->
  <div class="nh-sp" :class="{ 'nh-sp-some': !all }" :title="label">
    <svg v-if="all" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 12.8 9.5 17.8 19.5 6.8" /></svg>
    <svg v-else viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="4.2" opacity="0.32" />
      <circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="4.2" stroke-linecap="round" :stroke-dasharray="ring" transform="rotate(-90 12 12)" />
    </svg>
  </div>
</template>

<script>
export default {
  props: {
    facts: { type: Object, required: true }
  },
  computed: {
    all() {
      return this.facts.finished === this.facts.total
    },
    ring() {
      const c = 2 * Math.PI * 8
      const on = Math.max(c * 0.08, c * Math.min(1, Math.max(0, this.facts.finished / this.facts.total)))
      return `${on.toFixed(2)} ${(c - on).toFixed(2)}`
    },
    label() {
      if (this.all) return this.$getString('LabelSeriesAllFinished', [this.facts.total])
      return this.$getString('LabelSeriesSomeFinished', [this.facts.finished, this.facts.total])
    }
  }
}
</script>
