<template>
  <section v-if="book">
    <h2 class="pk-h">How was it?</h2>
    <div class="pk-rate" :data-entry="book.id">
      <button type="button" class="pk-rate-cover" :aria-label="book.title" @click="act.open(book.id)"><px-cover :src="book.cover" /></button>
      <div>
        <b>{{ book.title }}</b>
        <p>{{ book.author }}</p>
        <px-stars pick :value="given" :step="facts.starStep" :u="3" @pick="rate" />
      </div>
    </div>
    <button v-if="facts.books.length > 1" type="button" class="pk-more" @click="next">Next one ({{ at + 1 }}/{{ facts.books.length }})<px-icon n="chevron-right" :s="20" /></button>
  </section>
</template>

<script>
import PxCover from '../ui/Cover.vue'
import PxIcon from '../ui/Icon.vue'
import PxStars from '../ui/Stars.vue'

// One book at a time, and the stars are right there
export default {
  components: { PxCover, PxIcon, PxStars },
  props: ['facts', 'act', 'options'],
  data: () => ({ number: 0, given: 0 }),
  computed: {
    at() {
      return this.facts.books.length ? this.number % this.facts.books.length : 0
    },
    book() {
      return this.facts.books[this.at]
    }
  },
  watch: {
    'book.id'() {
      this.given = 0
    }
  },
  methods: {
    next() {
      this.number++
    },
    async rate(stars) {
      this.given = stars
      if (!(await this.act.rate(this.book.id, stars))) this.given = 0
    }
  }
}
</script>
