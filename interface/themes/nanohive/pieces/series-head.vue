<template>
  <div id="nh-series-header" :class="{ 'nh-sh-loading': facts.loading }">
    <div v-if="facts.cover" class="nh-sh-cover nh-on" v-saved-cover:mid.bg="facts.cover">
      <!-- NH source: nhSpPaint() (enhancements.js:6222-6244) — same badge as the shelf card -->
      <series-finished v-if="facts.finished" :facts="{ finished: facts.finished, total: facts.counted }" />
    </div>
    <div class="nh-sh-eyebrow">{{ $strings.LabelSeries }}</div>
    <h1>{{ facts.name }}</h1>
    <div v-if="authorLine || facts.loading" class="nh-sh-author">{{ authorLine }}</div>
    <div v-if="statsLine || facts.loading" class="nh-sh-stats">{{ statsLine }}</div>
    <!-- NH source: nhSeriesBooksAvg() (enhancements.js:3843-3883) — the series
         rating is DERIVED from the member books' own ratings, not a separate
         user-entered series rating. Read-only, no picker. -->
    <div v-if="facts.rating" class="nh-sh-rate">
      <span v-nh-star-nudge class="nh-rt-stars">
        <span>★★★★★</span>
        <span class="nh-rt-fill" :style="{ width: fillOf(facts.rating.average) + '%' }">★★★★★</span>
      </span>
      <span class="nh-rt-score">{{ Number(facts.rating.average.toFixed(2)) }}</span>
    </div>
    <p v-if="facts.description || facts.loading" ref="desc" class="nh-sh-desc" :class="{ 'nh-open': open }">{{ facts.description }}</p>
    <button v-if="clamped || open" type="button" class="nh-sh-more" @click="open = !open">
      {{ open ? $strings.ButtonShowLess : $strings.ButtonShowMore }}
    </button>
  </div>
</template>

<script>
import { fillOf } from '@/interface/kit/stars'
import SeriesFinished from './series-finished.vue'

// NH source: book-details.js nhSeriesHeader() (lines 1973-2058) for the general shape, enhancements.js's
// (lines 3633-3823), which supersedes it, for the cover, rating and description
export default {
  components: { SeriesFinished },
  props: {
    facts: { type: Object, required: true }
  },
  data: () => ({ open: false, clamped: false }),
  computed: {
    authorLine() {
      const { authors } = this.facts
      if (!authors.length) return ''
      return this.$getString('LabelByAuthor', [authors.slice(0, 2).join(', ') + (authors.length > 2 ? ` ${this.$strings.LabelAndMore}` : '')])
    },
    statsLine() {
      const { total, seconds } = this.facts
      if (!total) return ''
      // Round to whole minutes first, or 41:59:45 becomes "41h 60m"
      const minutes = Math.round(seconds / 60)
      return [this.$getString('LabelNumBooks', [total]), seconds > 60 && `${Math.floor(minutes / 60)}h ${minutes % 60}m`].filter(Boolean).join(' · ')
    }
  },
  watch: {
    open: 'measure',
    'facts.description': 'measure'
  },
  methods: {
    fillOf,
    async measure() {
      await this.$nextTick()
      const { desc } = this.$refs
      this.clamped = !!desc && !this.open && desc.scrollHeight > desc.clientHeight + 2
    }
  },
  mounted() {
    this.measure()
    // NH source: document.body.classList.add('nh-series-page') (book-details.js line 2041) — gates the
    // series-page toolbar transparency (core.js lines 695-701)
    document.documentElement.classList.add('nh-series-page')
  },
  beforeDestroy() {
    document.documentElement.classList.remove('nh-series-page')
  }
}
</script>
