<template>
  <div class="pk-page">
    <h1 class="pk-hiscore">HI-SCORE</h1>
    <p v-if="facts.loading" class="pk-note pk-note-big">Loading...</p>
    <template v-else>
      <theme-part v-if="facts.yearIsOver" name="year-review" />
      <dl class="pk-scores">
        <div><dd>{{ facts.finished }}</dd><dt>finished</dt></div>
        <div><dd>{{ facts.days }}</dd><dt>days played</dt></div>
        <div><dd>{{ facts.minutes.toLocaleString() }}</dd><dt>minutes</dt></div>
        <div><dd>{{ facts.inARow }}</dd><dt>days in a row</dt></div>
      </dl>
      <h2 class="pk-h">This week</h2>
      <ol class="pk-week">
        <li v-for="one in facts.week" :key="one.id"><small>{{ one.seconds ? span(one.seconds) : '' }}</small><span><i v-for="n in blocks(one.seconds)" :key="n" /></span><b>{{ new Date(one.day).toLocaleDateString([], { weekday: 'short' }) }}</b></li>
      </ol>
      <theme-part name="ranking" />
      <theme-part name="finished-tools" />
      <template v-if="facts.sessions.length">
        <h2 class="pk-h">Last played</h2>
        <ul class="pk-files"><li v-for="one in facts.sessions" :key="one.id"><span>{{ one.title }}<small>{{ day(one.when) }}</small></span><b>{{ span(one.seconds) }}</b></li></ul>
      </template>
      <theme-part name="library-numbers" />
      <theme-part v-if="!facts.yearIsOver" name="year-review" />
    </template>
  </div>
</template>

<script>
import { day, span } from '../words'

// How high the highest day is
const HIGH = 10

export default {
  props: ['facts', 'act', 'options'],
  computed: {
    most() {
      return Math.max(1, ...this.facts.week.map((one) => one.seconds))
    }
  },
  methods: {
    day,
    span,
    blocks(seconds) {
      return seconds ? Math.max(1, Math.round((seconds / this.most) * HIGH)) : 0
    }
  }
}
</script>
