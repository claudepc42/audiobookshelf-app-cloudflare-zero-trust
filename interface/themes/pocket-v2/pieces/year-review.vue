<template>
  <!-- A year is a game you have finished: this is the ending, with the credits rolling by -->
  <section class="p2-ending">
    <div class="p2-btns p2-btns-year"><px-button wide line :word="$strings.LabelYearReviewShow" @click="act.show()" /></div>
    <px-window own :open="facts.shown" at="full" :title="`${facts.year}`" @close="act.show()">
      <p v-if="facts.loading" class="p2-note p2-note-big">{{ $strings.MessageLoading }}</p>
      <p v-else-if="facts.seconds === null" class="p2-note p2-note-big">The server did not answer.<br /><button type="button" class="p2-link" @click="act.refresh()">Try again</button></p>
      <div v-else ref="credits" class="p2-credits" @pointerdown="held = true" @pointerup="held = false" @pointercancel="held = false">
        <h2>{{ facts.year }}</h2>
        <p>a year with books</p>
        <template v-for="one in lines">
          <h3 :key="`${one.what} name`">{{ one.what }}</h3>
          <p v-for="(line, i) in one.who" :key="`${one.what} ${i}`"><b>{{ line[0] }}</b>{{ line[1] ? ` ${line[1]}` : '' }}</p>
        </template>
        <div v-if="facts.covers.length" class="p2-credits-covers"><px-cover v-for="(cover, i) in facts.covers.slice(0, 12)" :key="i" :src="cover" /></div>
        <h2>THE END</h2>
        <px-sprite :rows="friend.icon" :u="4" />
        <p>Thank you for listening</p>
        <template v-if="facts.pictures.length">
          <h3>To show around</h3>
          <div v-for="one in facts.pictures" :key="one.id" :data-entry="one.id" class="p2-postcard">
            <img v-if="one.picture" :src="one.picture" :alt="NAMES[one.id]" />
            <p v-else>Being drawn...</p>
            <h4>{{ NAMES[one.id] }}</h4>
            <div><px-select v-if="one.versions > 1" :name="NAMES[one.id]" :choices="versions(one)" :value="String(one.number)" @pick="show(one, Number($event))" /><px-button small icon="share" word="Share" :disabled="!one.picture" @click="act.share(one.id)" /></div>
          </div>
          <div class="p2-btns p2-btns-mid"><px-button wide small line icon="reload" word="Count again" @click="act.refresh()" /></div>
        </template>
      </div>
    </px-window>
  </section>
</template>

<script>
import { company } from '../ui/company'
import PxButton from '../ui/Button.vue'
import PxCover from '../ui/Cover.vue'
import PxSelect from '../ui/Select.vue'
import PxSprite from '../ui/Sprite.vue'
import PxWindow from '../ui/Window.vue'
import { count, span } from '../words'
import { figureOf } from '../world/who'

// How fast the credits roll, in points a second, and how long they wait before they start
const PACE = 26
const WAIT = 1600

export default {
  components: { PxButton, PxCover, PxSelect, PxSprite, PxWindow },
  props: ['facts', 'act', 'options'],
  data: () => ({ held: false, NAMES: { mine: 'Your year', short: 'The short one', server: 'The whole server' } }),
  computed: {
    friend: () => figureOf(company.active),
    ready() {
      return this.facts.shown && !this.facts.loading && this.facts.seconds !== null
    },
    lines() {
      const { seconds, sessions, finished, listened, authors, genres, narrator, month, longest } = this.facts
      const each = (list) => list.map(({ name, seconds: time }) => [name, span(time)])
      return [
        { what: 'Starring', who: [['You'], [`and ${this.friend.name}`]] },
        narrator && { what: 'With the voice of', who: each([narrator]) },
        authors.length && { what: 'Stories by', who: each(authors) },
        genres.length && { what: 'Worlds', who: each(genres) },
        { what: 'Time played', who: [[span(seconds)], [`in ${count(sessions, 'session')}`]] },
        { what: 'Books', who: [[`${finished} cleared`], [`${listened} heard`]] },
        longest && { what: 'Longest level', who: [[longest.title, longest.seconds ? span(longest.seconds) : '']] },
        month && { what: 'Best month', who: [[new Date(month.start).toLocaleDateString([], { month: 'long' }), span(month.seconds)]] }
      ].filter(Boolean)
    }
  },
  watch: {
    ready: {
      immediate: true,
      handler(ready) {
        cancelAnimationFrame(this.rolling)
        if (ready) this.$nextTick(this.roll)
      }
    }
  },
  beforeDestroy() {
    cancelAnimationFrame(this.rolling)
  },
  methods: {
    versions: ({ versions }) => Array.from({ length: versions }, (_, i) => ({ id: String(i + 1), name: `Picture ${i + 1}` })),
    // The app only knows "the next one". It draws once, however often it is told so in one go
    show({ id, number, versions }, wanted) {
      for (let left = (wanted - number + versions) % versions; left > 0; left--) this.act.other(id)
    },
    // Until you take over
    roll() {
      const page = this.$refs.credits?.parentElement
      if (!page || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      let last = null
      let at = page.scrollTop
      const began = performance.now()
      const step = (now) => {
        if (this.held || Math.abs(page.scrollTop - at) > 3) return
        if (now - began > WAIT) {
          at += (PACE * Math.min(80, now - (last ?? now))) / 1000
          page.scrollTop = at
          last = now
        }
        if (at < page.scrollHeight - page.clientHeight) this.rolling = requestAnimationFrame(step)
      }
      this.rolling = requestAnimationFrame(step)
    }
  }
}
</script>
