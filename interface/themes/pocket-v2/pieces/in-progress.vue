<template>
  <div class="p2-party">
    <section v-if="lead" class="p2-stage" :data-entry="lead.id">
      <div class="p2-stage-cover">
        <button type="button" class="p2-stage-open" :aria-label="`About ${lead.title}`" @click="act.open(lead.id)"><px-cover :src="lead.cover" big /></button>
        <!-- It takes the book off this list. A corner of its own, away from everything you press all the time -->
        <button type="button" class="p2-stage-x" :aria-label="`Remove ${lead.title}`" @click="remove(lead)"><px-icon n="close" :s="22" /></button>
      </div>
      <div ref="card" class="p2-box p2-stage-box">
        <h2 ref="title">{{ lead.title }}</h2>
        <p ref="author" class="p2-stage-author">{{ lead.author }}</p>
        <px-bar :pct="lead.percent" :n="12" />
        <p>{{ Math.round(lead.percent) }}%<template v-if="lead.secondsLeft">, {{ span(lead.secondsLeft) }} left</template></p>
      </div>
    </section>
    <div class="p2-box p2-stage-menu">
      <theme-part name="greeting" />
      <!-- A podcast as a whole can't be continued -->
      <div v-if="lead && lead.kind === 'podcast'" class="p2-btns p2-btns-in">
        <px-button wide icon="chevron-right" word="Open" @click="act.open(lead.id)" />
        <px-button icon="dots" aria-label="Options" @click="act.more(lead.id)" />
      </div>
      <div v-else-if="lead" class="p2-words p2-words-in">
        <px-word v-if="lead.canListen" key="listen" main :word="lead.starting ? $strings.MessageLoading : lead.playing ? $strings.ButtonPause : 'Continue'" :all="[$strings.MessageLoading, $strings.ButtonPause, 'Continue']" @click="lead.playing ? act.pause(lead.id) : act.continue(lead.id)" />
        <px-word v-else-if="lead.canRead" key="read" main word="Read" @click="act.read(lead.id)" />
        <px-word v-else key="open" main word="Open" @click="act.open(lead.id)" />
        <px-word v-if="lead.arriving !== null" key="arriving" :word="`${lead.arriving}%`" :all="['Download']" to="/downloading" />
        <px-word v-else-if="lead.canDownload" key="download" word="Download" @click="act.download(lead.id)" />
        <px-word key="options" word="Options" @click="act.more(lead.id)" />
      </div>
      <p v-else class="p2-note">{{ facts.loading ? $strings.MessageLoading : 'Pick a book to start' }}</p>
    </div>
    <ul v-if="others.length" class="p2-members">
      <li v-for="book in shown" :key="book.id" :data-entry="book.id">
        <button type="button" :aria-label="`Bring ${book.title} to the front`" @click="bring(book.id)"><px-cover :src="book.cover" /><span><b>{{ book.title }}</b><px-bar :pct="book.percent" :n="7" /><small>{{ Math.round(book.percent) }}%</small></span></button>
      </li>
    </ul>
    <px-more v-if="others.length > FEW" :word="all ? 'Fewer' : `${others.length - FEW} more`" :less="all" @click="all = !all" />
  </div>
</template>

<script>
import { ask } from '@/interface/kit'
import PxBar from '../ui/Bar.vue'
import PxButton from '../ui/Button.vue'
import PxCover from '../ui/Cover.vue'
import PxIcon from '../ui/Icon.vue'
import PxMore from '../ui/More.vue'
import PxWord from '../ui/Word.vue'
import { span } from '../words'

// How many of the others you see at once
const FEW = 4
// How many lines title and author get on the card, the first that fits
const LINES = [[3, 2], [3, 1], [2, 2], [2, 1], [1, 1]]

export default {
  components: { PxBar, PxButton, PxCover, PxIcon, PxMore, PxWord },
  props: ['facts', 'act', 'options'],
  data: () => ({ FEW, all: false, front: null }),
  computed: {
    // The one on the stage: the one you brought there, or the one you touched last
    lead() {
      const { books, focus } = this.facts
      return books.find(({ id }) => id === (this.front || focus)) || books[0]
    },
    others() {
      return this.facts.books.filter((book) => book !== this.lead)
    },
    shown() {
      return this.all ? this.others : this.others.slice(0, FEW)
    }
  },
  mounted() {
    this.eye = new ResizeObserver(this.share)
    this.eye.observe(this.$el)
    document.fonts?.ready.then(this.share)
  },
  updated() {
    this.share()
  },
  beforeDestroy() {
    this.eye.disconnect()
  },
  methods: {
    span,
    // The card is no higher than the cover beside it. How far you are always has to be on it, so a long title gives up lines
    share() {
      const { card, title, author } = this.$refs
      if (!card) return
      for (const [lines, names] of LINES) {
        title.style.webkitLineClamp = lines
        author.style.webkitLineClamp = names
        if (card.scrollHeight <= card.clientHeight) return
      }
    },
    bring(id) {
      this.front = id
      this.act.focus(id)
    },
    async remove({ id, title }) {
      if (await ask({ title: `Remove ${title}?`, text: 'It leaves this list. Your place in the book stays.', yes: this.$strings.ButtonRemove })) this.act.remove(id)
    }
  }
}
</script>
