<template>
  <div class="p2-head">
    <div class="p2-head-top">
      <px-cover :src="facts.cover" none="archive" />
      <div>
        <h1>{{ facts.name }}</h1>
        <p v-if="facts.authors.length">{{ facts.authors.slice(0, 2).join(', ') }}{{ facts.authors.length > 2 ? ` and ${facts.authors.length - 2} more` : '' }}</p>
        <p v-if="facts.total">{{ count(facts.total, 'book') }}{{ facts.seconds ? `, ${span(facts.seconds)}` : '' }}</p>
        <p v-if="facts.rating" class="p2-head-stars"><px-stars :value="facts.rating.average" />{{ facts.rating.average.toFixed(2) }}</p>
      </div>
    </div>
    <button v-if="facts.description" type="button" class="p2-story" :class="{ 'p2-story-all': all }" :aria-expanded="String(all)" @click="all = !all">{{ facts.description }}</button>
    <div v-if="facts.total" class="p2-head-score"><px-bar :pct="facts.counted ? (facts.finished / facts.counted) * 100 : 0" :n="24" /><b>{{ facts.finished === facts.counted && facts.counted ? 'ALL CLEAR!' : `${facts.finished} of ${facts.counted} finished` }}</b></div>
    <p v-else-if="facts.loading" class="p2-note">{{ $strings.MessageLoading }}</p>
  </div>
</template>

<script>
import PxBar from '../ui/Bar.vue'
import PxCover from '../ui/Cover.vue'
import PxStars from '../ui/Stars.vue'
import { count, span } from '../words'

export default { components: { PxBar, PxCover, PxStars }, props: ['facts', 'act', 'options'], data: () => ({ all: false }), methods: { count, span } }
</script>
