<template>
  <section>
    <h2 class="p2-h">Top players</h2>
    <p v-if="facts.loading" class="p2-note">{{ $strings.MessageLoading }}</p>
    <div v-else-if="!facts.sharing" class="p2-start"><p>Share how much you listen, and see the others?</p><px-button word="Join in" @click="act.share()" /></div>
    <template v-else>
      <p v-if="facts.joining" class="p2-note">Your numbers are on the way</p>
      <div v-if="facts.people.length" class="p2-btns p2-btns-periods"><px-button v-for="(name, id) in PERIODS" :key="id" :line="id !== facts.period" :word="$strings[name]" :aria-pressed="String(id === facts.period)" @click="act.setPeriod(id)" /></div>
      <ol class="p2-top-ten">
        <li v-for="(one, i) in facts.people" :key="one.id"><b>{{ place(i + 1) }}</b><px-cover :src="one.photo" none="user" /><span>{{ one.name }}</span><em>{{ span(one.seconds) }}</em></li>
      </ol>
      <p v-if="facts.people.length" class="p2-note">{{ count(facts.active, 'player') }}, {{ span(facts.total) }} in all, {{ span(facts.average) }} each</p>
      <p v-else class="p2-note">Nobody else yet</p>
      <div v-if="!facts.admin" class="p2-framed"><button type="button" class="p2-frame" @click="act.stop()"><span>{{ $strings.ButtonStopSharing }}</span></button></div>
    </template>
  </section>
</template>

<script>
import PxButton from '../ui/Button.vue'
import PxCover from '../ui/Cover.vue'
import { count, span } from '../words'

const PERIODS = { week: 'LabelWeek', month: 'LabelMonth', year: 'LabelYear', all: 'LabelAll' }

export default {
  components: { PxButton, PxCover },
  props: ['facts', 'act', 'options'],
  data: () => ({ PERIODS }),
  methods: { count, span, place: (n) => `${n}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th'}` }
}
</script>
