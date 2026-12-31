<template>
  <!-- Who goes along, and how far they have come. Every level can be looked at, also the ones that are still to come. How they got
       to one is played again, as often as you like, but only when they have been there -->
  <div class="p2-company">
    <div class="p2-company-stage"><px-stage ref="stage" alone playing :figure="figure.id" :level="shown" :far="far / 100" :secret="secret" /></div>
    <ul class="p2-company-all">
      <li v-for="{ id, level } in facts.companions" :key="id" :data-entry="id">
        <button v-if="known(id)" type="button" :class="{ on: id === facts.active }" :aria-label="`Take along: ${nameOf(id, level)}`" :aria-pressed="String(id === facts.active)" @click="take(id)">
          <span><px-sprite :rows="known(id).icon" :u="2" /></span>
          <small>LV {{ level }}</small>
        </button>
      </li>
    </ul>
    <p class="p2-company-says"><b>{{ secret ? '???' : nameOf(figure.id, shown) }}</b><b>LEVEL {{ shown }}</b><small v-if="shown > one.level">NOT YET</small><br />{{ secret ? 'You will see when it gets there' : figure.levels[shown - 1] }}</p>
    <ol class="p2-company-levels">
      <li v-for="n in 5" :key="n"><button type="button" :class="{ on: n === shown, had: n <= one.level }" :aria-label="`Look at level ${n}`" :aria-pressed="String(n === shown)" @click="look(n)">{{ n }}</button></li>
    </ol>
    <div v-if="one.fresh" class="p2-btns p2-btns-form"><px-button wide :word="`New: level ${one.level}!`" @click="celebrate" /></div>
    <div class="p2-company-points">
      <px-bar :pct="far" :n="24" />
      <p v-if="!facts.counting">Sign in, and it starts to count</p>
      <p v-else><b>{{ one.to === null ? 'As high as it gets' : `${one.to - one.points} points to level ${one.level + 1}` }}</b><br />Together: {{ span(one.seconds) }} heard, {{ count(one.books, 'book') }} finished</p>
      <small>An hour is 10 points, a finished book 100</small>
    </div>
  </div>
</template>

<script>
import PxBar from '../ui/Bar.vue'
import PxButton from '../ui/Button.vue'
import PxSprite from '../ui/Sprite.vue'
import PxStage from '../ui/Stage.vue'
import { count, span } from '../words'
import { FIGURES, figureOf, nameOf } from '../world/who'

export default {
  components: { PxBar, PxButton, PxSprite, PxStage },
  props: ['facts', 'act', 'options'],
  data: () => ({ looked: null }),
  computed: {
    one() {
      return this.facts.companions.find(({ id }) => id === this.facts.active)
    },
    figure() {
      return figureOf(this.facts.active)
    },
    shown() {
      return this.looked || this.one.level
    },
    // What comes out of the egg is not told before
    secret() {
      return !!this.figure.nameAt && this.shown > this.one.level
    },
    far() {
      const { points, from, to } = this.one
      return to === null ? 100 : ((points - from) / (to - from)) * 100
    }
  },
  methods: {
    count,
    nameOf,
    span,
    look(n) {
      this.looked = n
      if (n > 1 && n <= this.one.level) this.$nextTick(() => this.$refs.stage?.evolve())
    },
    celebrate() {
      this.look(this.one.level)
      this.act.seen(this.one.id)
    },
    take(id) {
      this.looked = null
      this.act.choose(id)
    },
    known: (id) => FIGURES.find((figure) => figure.id === id)
  }
}
</script>
