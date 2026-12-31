<template>
  <section v-if="facts.finished.length || facts.almost.length">
    <template v-if="facts.almost.length">
      <h2 class="pk-h">Almost there</h2>
      <ul class="pk-rows"><li v-for="book in facts.almost" :key="book.id" class="pk-row" :data-entry="book.id"><span class="pk-row-main"><px-cover :src="book.cover" /><span class="pk-row-text"><b>{{ book.title }}</b><px-bar :pct="book.percent" :n="12" /></span></span><button type="button" class="pk-cmd on" @click="act.finish(book.id)">Done</button></li></ul>
    </template>
    <template v-if="facts.finished.length">
      <h2 class="pk-h">Trophies x{{ facts.finished.length }}</h2>
      <ul class="pk-rows"><li v-for="book in all ? facts.finished : facts.finished.slice(0, 4)" :key="book.id" class="pk-row" :data-entry="book.id"><span class="pk-row-main"><px-cover :src="book.cover" /><span class="pk-row-text"><b>{{ book.title }}</b><input class="pk-field" type="date" :aria-label="`${book.title}: finished on`" :value="toDay(book.when)" @change="change(book.id, $event)" /></span></span></li></ul>
      <button v-if="facts.finished.length > 4" type="button" class="pk-more" @click="all = !all">{{ all ? 'Fewer' : `All ${facts.finished.length}` }}</button>
    </template>
  </section>
</template>

<script>
import { fromDay, toDay } from '@/interface/kit/days'
import PxBar from '../ui/Bar.vue'
import PxCover from '../ui/Cover.vue'

export default {
  components: { PxBar, PxCover },
  props: ['facts', 'act', 'options'],
  data: () => ({ all: false }),
  methods: {
    toDay,
    change(id, event) {
      const time = fromDay(event.target.value)
      if (time) this.act.changeDate(id, time)
    }
  }
}
</script>
