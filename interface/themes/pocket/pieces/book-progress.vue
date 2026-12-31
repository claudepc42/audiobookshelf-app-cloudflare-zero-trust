<template>
  <div v-if="facts.finished || facts.percent > 0" class="pk-life">
    <b>{{ facts.finished ? 'CLEAR!' : `${Math.round(facts.percent)}%` }}</b>
    <px-bar :pct="facts.finished ? 100 : facts.percent" :n="12" />
    <small v-if="facts.finished && facts.finishedOn">{{ day(facts.finishedOn) }}</small>
    <small v-else-if="facts.secondsLeft">{{ span(facts.secondsLeft) }} left</small>
  </div>
</template>

<script>
import PxBar from '../ui/Bar.vue'
import { day, span } from '../words'

export default { components: { PxBar }, props: ['facts', 'act', 'options'], methods: { day, span } }
</script>
