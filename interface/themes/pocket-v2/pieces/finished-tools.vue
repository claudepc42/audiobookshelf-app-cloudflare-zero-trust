<template>
  <section v-if="facts.finished.length || facts.almost.length">
    <template v-if="facts.almost.length">
      <h2 class="p2-h">Almost there</h2>
      <ul class="p2-rows"><li v-for="book in facts.almost" :key="book.id" class="p2-row" :data-entry="book.id"><span class="p2-row-main"><px-cover :src="book.cover" /><span class="p2-row-text"><b>{{ book.title }}</b><px-bar :pct="book.percent" :n="12" /></span></span><px-button small word="Done" @click="act.finish(book.id)" /></li></ul>
    </template>
    <template v-if="facts.finished.length">
      <h2 class="p2-h">Trophies x{{ facts.finished.length }}</h2>
      <ul class="p2-rows"><li v-for="book in all ? facts.finished : facts.finished.slice(0, 4)" :key="book.id" class="p2-row" :data-entry="book.id"><span class="p2-row-main"><px-cover :src="book.cover" /><span class="p2-row-text"><b>{{ book.title }}</b><small class="p2-calm">{{ day(book.when) }}</small></span></span></li></ul>
      <px-more v-if="facts.finished.length > 4" :less="all" :word="all ? 'Fewer' : `All ${facts.finished.length}`" @click="all = !all" />
    </template>
  </section>
</template>

<script>
import PxBar from '../ui/Bar.vue'
import PxButton from '../ui/Button.vue'
import PxCover from '../ui/Cover.vue'
import PxMore from '../ui/More.vue'
import { day } from '../words'

export default {
  components: { PxBar, PxButton, PxCover, PxMore },
  props: ['facts', 'act', 'options'],
  data: () => ({ all: false }),
  // The days are only to read in here. On the page of a book the day can be put right, for one that was ticked off by hand
  methods: { day }
}
</script>
