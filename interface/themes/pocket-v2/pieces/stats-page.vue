<template>
  <div class="p2-page">
    <h1 class="p2-hiscore">HI-SCORE</h1>
    <p v-if="facts.loading" class="p2-note p2-note-big">{{ $strings.MessageLoading }}</p>
    <template v-else>
      <theme-part v-if="facts.yearIsOver" name="year-review" />
      <dl class="p2-scores">
        <div><dd>{{ facts.finished }}</dd><dt>finished</dt></div>
        <div><dd>{{ facts.days }}</dd><dt>days played</dt></div>
        <div><dd>{{ facts.minutes.toLocaleString() }}</dd><dt>minutes</dt></div>
        <div><dd>{{ facts.inARow }}</dd><dt>days in a row</dt></div>
      </dl>
      <h2 class="p2-h">This week</h2>
      <ol class="p2-week">
        <li v-for="one in facts.week" :key="one.id"><small>{{ one.seconds ? span(one.seconds) : '' }}</small><span><i v-for="n in blocks(one.seconds)" :key="n" /></span><b>{{ new Date(one.day).toLocaleDateString([], { weekday: 'short' }) }}</b></li>
      </ol>
      <theme-part name="companions">
        <template #facts="{ facts: friends }">
          <button type="button" class="p2-friend" @click="company.open = true">
            <px-sprite :rows="figureOf(friends.active).icon" :u="3" />
            <span><b>{{ nameOf(friends.active, friend(friends).level) }}</b><small>{{ span(friend(friends).seconds) }} heard together</small></span><b>LV {{ friend(friends).level }}</b>
          </button>
        </template>
      </theme-part>
      <theme-part name="ranking" />
      <theme-part name="finished-tools" />
      <template v-if="facts.sessions.length">
        <h2 class="p2-h">Last played</h2>
        <ul class="p2-files"><li v-for="one in facts.sessions" :key="one.id"><span>{{ one.title }}<small>{{ day(one.when) }}</small></span><b>{{ span(one.seconds) }}</b></li></ul>
      </template>
      <theme-part name="library-numbers" />
      <theme-part v-if="!facts.yearIsOver" name="year-review" />
    </template>
  </div>
</template>

<script>
import { company } from '../ui/company'
import PxSprite from '../ui/Sprite.vue'
import { day, span } from '../words'
import { figureOf, nameOf } from '../world/who'

// How high the highest day is
const HIGH = 10

export default {
  components: { PxSprite },
  props: ['facts', 'act', 'options'],
  data: () => ({ company }),
  computed: {
    most() {
      return Math.max(1, ...this.facts.week.map((one) => one.seconds))
    }
  },
  methods: {
    day,
    figureOf,
    nameOf,
    span,
    friend: ({ active, companions }) => companions.find(({ id }) => id === active),
    blocks(seconds) {
      return seconds ? Math.max(1, Math.round((seconds / this.most) * HIGH)) : 0
    }
  }
}
</script>
