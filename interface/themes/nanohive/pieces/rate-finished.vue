<template>
  <div class="nh-rf-row">
    <h2 class="nh-rf-heading">{{ strings.title }}</h2>
    <div class="nh-rf-scroll">
      <button v-for="book in facts.books" :key="book.id" type="button" class="nh-rf-card" @click="openSheet(book)">
        <div class="nh-rf-cover" v-saved-cover.bg="book.cover" />
        <p class="nh-rf-title">{{ book.title }}</p>
        <p class="nh-rf-cta">
          <span class="nh-rt-stars">★★★★★</span>
          <span>{{ strings.rate }}</span>
        </p>
      </button>
    </div>

    <div v-if="active" id="nh-rf-sheet" @click.self="closeSheet">
      <div class="nh-rt-modal-bg" @click="closeSheet"></div>
      <div class="nh-rt-modal-box">
        <div class="nh-rt-modal-head">
          <span>{{ strings.sheetTitle }}</span>
          <button type="button" class="nh-rt-modal-x" @click="closeSheet">×</button>
        </div>
        <div class="nh-rf-sheet-top">
          <div class="nh-rf-sheet-cover" v-saved-cover:mid.bg="active.cover" />
          <div class="nh-rf-sheet-meta">
            <p class="nh-rf-sheet-t">{{ active.title }}</p>
            <p class="nh-rf-sheet-a">{{ active.author }}</p>
          </div>
        </div>
        <div class="nh-rf-pick" @mousemove="onPickerMove" @mouseleave="preview = null" @click="onPickerClick" @touchstart.passive="onPickerMove">
          <span class="nh-rt-stars">
            <span>★★★★★</span>
            <span class="nh-rt-fill" :style="{ width: fillOf(preview !== null ? preview : picked) + '%' }">★★★★★</span>
          </span>
        </div>
        <p class="nh-rf-val">{{ picked ? starText(picked, facts.starStep) : strings.pickHint }}</p>
        <nuxt-link :to="`/item/${active.id}`" class="nh-rt-link" @click.native="closeSheet">{{ strings.openBook }}</nuxt-link>
      </div>
    </div>
  </div>
</template>

<script>
// NH source: "Rate what you finished" home shelf (enhancements.js nhRateFinished, lines 10770-10959)
import { fillOf, starsAt, starText } from '@/interface/kit/stars'
import { rateFinishedWords } from '../words'

export default {
  props: {
    facts: { type: Object, required: true },
    act: { type: Object, required: true }
  },
  data() {
    return {
      active: null,
      picked: 0,
      preview: null
    }
  },
  computed: {
    strings() {
      return rateFinishedWords(this.$languageCodes.current)
    }
  },
  methods: {
    fillOf,
    starText,
    starsUnder(e) {
      return starsAt(e, e.currentTarget.querySelector('.nh-rt-stars'), this.facts.starStep)
    },
    onPickerMove(e) {
      this.preview = this.starsUnder(e)
    },
    async onPickerClick(e) {
      const stars = this.starsUnder(e)
      if (stars === null) return
      this.picked = stars
      // If it can't be saved the sheet just stays open, so the user can try again
      if (this.active && (await this.act.rate(this.active.id, stars))) setTimeout(() => this.closeSheet(), 400)
    },
    openSheet(book) {
      this.active = book
      this.picked = 0
      this.preview = null
    },
    closeSheet() {
      this.active = null
    }
  }
}
</script>
