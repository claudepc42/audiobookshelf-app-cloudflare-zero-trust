<template>
  <section v-if="facts.books.length">
    <h2 class="p2-h">How was it?</h2>
    <!-- All of them in a row. The stars are about the one in the frame -->
    <px-reel :items="items" @open="act.open($event)">
      <template #line="{ one }">
        <div class="p2-rate">
          <p class="p2-reel-says"><b>{{ one.title }}</b> {{ one.sub }}</p>
          <px-stars pick :value="one.id === giving ? given : 0" :step="facts.starStep" :u="3" @pick="rate(one.id, $event)" />
        </div>
      </template>
    </px-reel>
  </section>
</template>

<script>
import PxReel from '../ui/Reel.vue'
import PxStars from '../ui/Stars.vue'

export default {
  components: { PxReel, PxStars },
  props: ['facts', 'act', 'options'],
  data: () => ({ giving: null, given: 0 }),
  computed: {
    items() {
      return this.facts.books.map(({ id, title, author, cover }) => ({ id, covers: cover ? [cover] : [], title, sub: author, badge: '', pct: 0 }))
    }
  },
  methods: {
    // It leaves the row as soon as the server knows
    async rate(id, stars) {
      this.giving = id
      this.given = stars
      if (!(await this.act.rate(id, stars))) this.given = 0
    }
  }
}
</script>
