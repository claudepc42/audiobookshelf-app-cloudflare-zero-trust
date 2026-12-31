<template>
  <div class="pk-party">
    <section v-if="lead" class="pk-stage" :data-entry="lead.id">
      <button type="button" class="pk-stage-cover" :aria-label="`About ${lead.title}`" @click="act.open(lead.id)"><px-cover :src="lead.cover" big /></button>
      <div class="pk-box pk-stage-box">
        <h2>{{ lead.title }}</h2>
        <p>{{ lead.author }}</p>
        <px-bar :pct="lead.percent" :n="12" />
        <p>{{ Math.round(lead.percent) }}%<template v-if="lead.secondsLeft">, {{ span(lead.secondsLeft) }} left</template></p>
      </div>
    </section>
    <div class="pk-box pk-stage-menu">
      <theme-part name="greeting" />
      <div v-if="lead" class="pk-cmds pk-cmds-bare">
        <button v-if="lead.canListen" key="listen" type="button" class="pk-cmd on" @click="act.continue(lead.id)">{{ lead.playing ? 'Playing' : 'Continue' }}</button>
        <button v-else-if="lead.canRead" key="read" type="button" class="pk-cmd on" @click="act.read(lead.id)">Read</button>
        <button v-else key="open" type="button" class="pk-cmd on" @click="act.open(lead.id)">Open</button>
        <button type="button" class="pk-cmd" @click="act.remove(lead.id)">Remove</button>
        <button type="button" class="pk-cmd" @click="act.reset(lead.id)">Reset</button>
      </div>
      <p v-else class="pk-note">{{ facts.loading ? 'Loading...' : 'Pick a book to start' }}</p>
    </div>
    <ul v-if="others.length" class="pk-members">
      <li v-for="book in shown" :key="book.id" :data-entry="book.id">
        <button type="button" :aria-label="`Bring ${book.title} to the front`" @click="bring(book.id)"><px-cover :src="book.cover" /><span><b>{{ book.title }}</b><px-bar :pct="book.percent" :n="7" /><small>{{ Math.round(book.percent) }}%</small></span></button>
      </li>
    </ul>
    <button v-if="others.length > FEW" type="button" class="pk-more" @click="all = !all">{{ all ? 'Fewer' : `${others.length - FEW} more` }}<px-icon :n="all ? 'chevron-up' : 'chevron-down'" :s="20" /></button>
  </div>
</template>

<script>
import PxBar from '../ui/Bar.vue'
import PxCover from '../ui/Cover.vue'
import PxIcon from '../ui/Icon.vue'
import { span } from '../words'

// How many of the others you see at once
const FEW = 4

export default {
  components: { PxBar, PxCover, PxIcon },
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
  methods: {
    span,
    bring(id) {
      this.front = id
      this.act.focus(id)
    }
  }
}
</script>
