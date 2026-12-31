<template>
  <section class="pk-ratings">
    <h2 class="pk-h">Ratings<template v-if="facts.count"> {{ facts.average.toFixed(1) }} from {{ facts.count }}</template></h2>
    <div v-if="facts.canRate" class="pk-mine">
      <span>{{ facts.mine ? `You: ${starText(facts.mine.stars, facts.step)}` : 'Your stars?' }}</span>
      <px-stars pick :value="facts.mine ? facts.mine.stars : 0" :step="facts.step" :u="3" @pick="act.rate($event)" />
    </div>
    <p v-if="facts.mine && facts.mine.review && !facts.writing" class="pk-review">{{ facts.mine.review }}</p>
    <template v-if="facts.writing">
      <textarea class="pk-field" rows="4" :value="facts.draft" placeholder="What did you think?" aria-label="Your review" @input="act.type($event.target.value)" />
      <div class="pk-row-of"><button type="button" class="pk-cmd on" :disabled="facts.status === 'saving'" @click="act.saveReview()">Save</button><button type="button" class="pk-cmd" @click="act.write()">Later</button></div>
    </template>
    <p v-if="facts.status" class="pk-note">{{ facts.status === 'saving' ? 'Saving...' : 'That did not work' }}</p>
    <div v-if="facts.canRate && facts.mine" class="pk-row-of">
      <button v-if="!facts.writing" type="button" class="pk-cmd" @click="act.write()">{{ facts.mine.review ? 'Change it' : 'Write a review' }}</button>
      <button type="button" class="pk-cmd" @click="act.remove()">Remove mine</button>
    </div>
    <ul v-if="others.length" class="pk-voices">
      <li v-for="one in all ? others : others.slice(0, 1)" :key="one.id" :data-entry="one.id">
        <px-cover :src="one.photo" none="user" />
        <div><b>{{ one.name || 'Somebody' }}{{ one.hidden ? ' (hidden)' : '' }}</b><px-stars :value="one.stars" /><p v-if="one.review">{{ one.review }}</p><small v-if="one.when">{{ day(one.when) }}</small></div>
        <button v-if="one.canRemove" type="button" class="pk-ib" :aria-label="`Remove what ${one.name || 'somebody'} wrote`" @click="act.removeFrom(one.id)"><px-icon n="trash" :s="20" /></button>
      </li>
    </ul>
    <button v-if="others.length > 1" type="button" class="pk-more" @click="all = !all">{{ all ? 'Fewer' : `${others.length - 1} more` }}</button>
    <p v-if="!facts.count" class="pk-note">Nobody has rated it yet</p>
  </section>
</template>

<script>
import { starText } from '@/interface/kit/stars'
import PxCover from '../ui/Cover.vue'
import PxIcon from '../ui/Icon.vue'
import PxStars from '../ui/Stars.vue'
import { day } from '../words'

export default {
  components: { PxCover, PxIcon, PxStars },
  props: ['facts', 'act', 'options'],
  data: () => ({ all: false }),
  computed: {
    others() {
      return this.facts.everyone.filter((one) => !one.you || one.canRemove)
    }
  },
  methods: { day, starText }
}
</script>
