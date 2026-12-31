<template>
  <section>
    <h2 class="pk-h">Top players</h2>
    <p v-if="facts.loading" class="pk-note">Loading...</p>
    <div v-else-if="!facts.sharing" class="pk-start"><p>Share how much you listen, and see the others?</p><button type="button" class="pk-cmd on" @click="act.share()">Join in</button></div>
    <template v-else>
      <p v-if="facts.joining" class="pk-note">Your numbers are on the way</p>
      <div v-if="facts.people.length" class="pk-tools"><button v-for="(name, id) in PERIODS" :key="id" type="button" class="pk-cmd" :class="{ on: id === facts.period }" @click="act.setPeriod(id)">{{ name }}</button></div>
      <ol class="pk-top-ten">
        <li v-for="(one, i) in facts.people" :key="one.id"><b>{{ place(i + 1) }}</b><px-cover :src="one.photo" none="user" /><span>{{ one.name }}</span><em>{{ span(one.seconds) }}</em></li>
      </ol>
      <p v-if="facts.people.length" class="pk-note">{{ count(facts.active, 'player') }}, {{ span(facts.total) }} in all, {{ span(facts.average) }} each</p>
      <p v-else class="pk-note">Nobody else yet</p>
      <button v-if="!facts.admin" type="button" class="pk-more" @click="act.stop()">Stop sharing</button>
    </template>
  </section>
</template>

<script>
import PxCover from '../ui/Cover.vue'
import { count, span } from '../words'

const PERIODS = { week: 'Week', month: 'Month', year: 'Year', all: 'All' }

export default {
  components: { PxCover },
  props: ['facts', 'act', 'options'],
  data: () => ({ PERIODS }),
  methods: { count, span, place: (n) => `${n}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th'}` }
}
</script>
