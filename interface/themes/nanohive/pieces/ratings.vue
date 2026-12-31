<template>
  <div id="nh-ratings">
    <div class="nh-rt-main">
      <span id="nh-rt-picker" v-nh-star-nudge class="nh-rt-stars" @mousemove="aim" @mouseleave="aimed = null" @click="rate" @touchstart.passive="aim">
        <span>★★★★★</span>
        <span class="nh-rt-fill" :style="{ width: fillOf(aimed !== null ? aimed : facts.average) + '%' }">★★★★★</span>
      </span>
      <span class="nh-rt-score" :class="{ 'nh-rt-score-preview': aimed !== null }">{{ scoreText }}</span>
      <button v-if="facts.count" type="button" class="nh-rt-link" @click="listOpen = true">
        {{ countsText }}
      </button>
      <span v-if="!facts.mine" class="nh-rt-status">{{ statusText }}</span>
    </div>

    <div v-if="facts.canRate && facts.mine" class="nh-rt-your">
      <span class="nh-rt-your-label">{{ words.yourLabel }}</span>
      <span v-nh-star-nudge class="nh-rt-stars">
        <span>★★★★★</span>
        <span class="nh-rt-fill" :style="{ width: fillOf(facts.mine.stars) + '%' }">★★★★★</span>
      </span>
      <span class="nh-rt-avg">{{ textOf(facts.mine.stars) }}</span>
      <button type="button" class="nh-rt-link" @click="act.write">{{ facts.mine.review ? words.editReview : words.addReview }}</button>
      <button type="button" class="nh-rt-link" @click="change(act.remove)">{{ words.clear }}</button>
      <span class="nh-rt-status">{{ statusText }}</span>
    </div>

    <div v-if="facts.canRate && facts.writing" id="nh-rt-editor">
      <textarea id="nh-rt-review" :value="facts.draft" maxlength="1500" :placeholder="words.ph" @input="act.type($event.target.value)"></textarea>
      <div class="nh-rt-actions">
        <button type="button" class="nh-rt-btn" @click="change(act.saveReview)">{{ words.save }}</button>
      </div>
    </div>

    <div v-if="listOpen && facts.count" id="nh-rt-modal" @click.self="listOpen = false">
      <div class="nh-rt-modal-bg" @click="listOpen = false"></div>
      <div class="nh-rt-modal-box">
        <div class="nh-rt-modal-head">
          <span>{{ countsText }}</span>
          <button type="button" class="nh-rt-modal-x" @click="listOpen = false">×</button>
        </div>
        <div v-for="entry in facts.everyone" :key="entry.id" class="nh-rt-row">
          <div class="nh-rt-row-top">
            <!-- NH source: nhAvatarInto (enhancements.js:8095-8107) — simply doesn't render if unset -->
            <img v-if="entry.photo" :src="entry.photo" alt="" class="nh-rt-avatar" />
            <span class="nh-rt-user">
              {{ entry.name || words.anon }}{{ entry.you ? ` (${words.you})` : '' }}
              <span v-if="entry.hidden" class="material-symbols nh-rt-priv">visibility_off</span>
            </span>
            <span v-nh-star-nudge class="nh-rt-stars">
              <span>★★★★★</span>
              <span class="nh-rt-fill" :style="{ width: fillOf(entry.stars) + '%' }">★★★★★</span>
            </span>
            <span class="nh-rt-avg">{{ textOf(entry.stars) }}</span>
            <span v-if="entry.when" class="nh-rt-date">{{ dateOf(entry.when) }}</span>
            <button v-if="entry.canRemove" type="button" class="nh-rt-del" @click="change(() => act.removeFrom(entry.id))">{{ words.del }}</button>
          </div>
          <p v-if="entry.review" class="nh-rt-text">{{ entry.review }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { fillOf, starsAt, starText } from '@/interface/kit/stars'
import { ratingWords, wordFor } from '../words'

// NH source: the community ratings widget (book-details.js nhRtMaintain(), lines 1243-1292)
export default {
  props: {
    facts: { type: Object, required: true },
    act: { type: Object, required: true }
  },
  // aimed: the stars under your finger. byStars: the last thing you did was tapping them, which is the only one to say "…"
  data: () => ({ aimed: null, byStars: false, listOpen: false }),
  computed: {
    words() {
      return ratingWords(this.$languageCodes?.current)
    },
    scoreText() {
      if (this.aimed !== null) return this.textOf(this.aimed)
      return this.facts.count ? this.textOf(this.facts.average) : ''
    },
    countsText() {
      const { count, reviews } = this.facts
      const parts = [`${count} ${wordFor(count, this.words.ratingWords)}`]
      if (reviews) parts.push(`${reviews} ${wordFor(reviews, this.words.reviewWords)}`)
      return parts.join(' · ')
    },
    statusText() {
      if (this.facts.status === 'failed') return this.words.err
      return this.facts.status === 'saving' && this.byStars ? '…' : ''
    }
  },
  methods: {
    fillOf,
    textOf(stars) {
      return starText(stars, this.facts.step)
    },
    dateOf(time) {
      try {
        return new Date(time).toLocaleDateString(this.$languageCodes?.current)
      } catch (error) {
        return ''
      }
    },
    aim(event) {
      if (this.facts.canRate) this.aimed = starsAt(event, event.currentTarget, this.facts.step)
    },
    rate(event) {
      if (!this.facts.canRate) return
      const stars = starsAt(event, event.currentTarget, this.facts.step)
      if (stars === null) return
      this.byStars = true
      this.act.rate(stars)
    },
    change(what) {
      this.byStars = false
      what()
    }
  }
}
</script>
