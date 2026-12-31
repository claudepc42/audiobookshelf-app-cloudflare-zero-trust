<template>
  <!-- A book on the display. The page has all of it; a tap brings the bar with the buttons. The cross turns pages, unless something
       plays: then left and right belong to the player, and up and down still turn them -->
  <div v-if="facts.open" class="p2-read">
    <div class="p2-read-glass">
      <div class="p2-read-page" :class="{ 'p2-read-real': own.realBooks }"><slot /></div>
      <div class="p2-read-foot">
        <button v-if="turns" type="button" aria-label="Page before" @click="act.previous()"><i class="p2-tip p2-tip-left" /></button>
        <span v-if="facts.pages">{{ facts.page || 0 }}/{{ facts.pages }}</span>
        <px-bar v-if="facts.percent !== null" :pct="facts.percent" :n="20" />
        <span v-if="facts.percent !== null">{{ facts.percent }}%</span>
        <span v-else class="p2-grow">Push it up to read on</span>
        <button v-if="turns" type="button" aria-label="Next page" @click="act.next()"><i class="p2-tip" /></button>
      </div>
      <p v-if="facts.loading" class="p2-loading p2-read-loading">{{ $strings.MessageLoading }}</p>
      <div v-show="facts.tools || fresh" class="p2-bar">
        <button type="button" class="p2-ib" aria-label="Close the book" @click="act.close()"><px-icon n="chevron-left" :s="28" /></button>
        <b>{{ facts.title }}</b>
        <button v-if="facts.details.length" type="button" class="p2-ib" aria-label="About it" @click="open = 'details'"><px-icon n="info-box" /></button>
        <button v-if="facts.contents.length" type="button" class="p2-ib" aria-label="Contents" @click="open = 'contents'"><px-icon n="list-box" /></button>
        <button type="button" class="p2-ib" aria-label="Options" @click="open = 'options'"><px-icon n="sliders" /></button>
      </div>
    </div>

    <px-window own :open="open === 'contents'" title="Contents" @close="open = ''"><px-pick ref="contents" :options="contents" @pick="go" /></px-window>
    <px-window own :open="open === 'details'" title="About it" @close="open = ''">
      <dl class="p2-table"><template v-for="one in facts.details"><dt :key="`${one.id} name`">{{ one.name }}</dt><dd :key="one.id">{{ one.value }}</dd></template></dl>
    </px-window>
    <!-- Low, so that the page above it shows what you change -->
    <px-window own at="low" :open="open === 'options'" :title="$strings.HeaderEreaderSettings" @close="open = ''">
      <ul class="p2-tunes">
        <li v-for="one in settings" :key="one.id" :data-entry="one.id">
          <button v-if="one.kind === 'switch'" type="button" role="switch" class="p2-tune" :aria-checked="String(one.on)" @click="act.set(one.id, String(!one.on))"><span>{{ one.name }}</span><px-flip :on="one.on" /></button>
          <div v-else class="p2-tune p2-tune-short">
            <span>{{ one.name }}</span>
            <px-sides v-if="one.kind === 'choice'" :name="one.name" :choices="one.choices.map((id, i) => ({ id, name: one.choiceNames[i] }))" :value="one.value" @pick="act.set(one.id, $event)" />
            <px-range v-else :name="one.name" :value="Number(one.value)" :from="one.from" :to="one.to" :step="one.step" unit="%" @set="act.set(one.id, String($event))" />
          </div>
        </li>
        <li>
          <button type="button" role="switch" class="p2-tune" :aria-checked="String(own.realBooks)" @click="flipBooks"><span>The book’s own colors</span><px-flip :on="own.realBooks" /></button>
        </li>
      </ul>
    </px-window>
  </div>
</template>

<script>
import PxBar from '../ui/Bar.vue'
import PxFlip from '../ui/Flip.vue'
import PxIcon from '../ui/Icon.vue'
import { flipBooks, own } from '../ui/own'
import { takesPad } from '../ui/pad'
import PxPick from '../ui/Pick.vue'
import PxRange from '../ui/Range.vue'
import PxSides from '../ui/Sides.vue'
import PxWindow from '../ui/Window.vue'

// How long the bar stays when a book is opened
const HELLO = 3200

export default {
  components: { PxBar, PxFlip, PxIcon, PxPick, PxRange, PxSides, PxWindow },
  mixins: [takesPad],
  props: ['facts', 'act', 'options'],
  // open: which window. fresh: the book has just been opened
  data: () => ({ open: '', fresh: false, own }),
  computed: {
    contents() {
      return this.facts.contents.map(({ id, name, depth, here }) => ({ id, name, depth, chosen: here }))
    },
    // Where there is only on and off, it is a switch
    settings() {
      return this.facts.settings.map((one) => (one.choices.join() === 'true,false' ? { ...one, kind: 'switch', on: one.value === 'true' } : one))
    },
    padStrip() {
      const { cover, title, percent, tools } = this.facts
      return { cover, title, pct: percent, text: 'READING', name: tools ? 'Hide the bar' : 'Show the bar', do: this.act.toggleTools }
    },
    // A mobi has no pages, it is one long one
    turns() {
      return this.facts.kind !== 'mobi'
    },
    padKeys() {
      const { act, turns } = this
      if (!this.facts.open) return null
      return {
        left: { icon: 'chevron-left', name: 'Page before', do: turns && act.previous },
        right: { icon: 'chevron-right', name: 'Next page', do: turns && act.next },
        up: { icon: 'chevron-up', name: 'Page before', do: () => this.padTurn(-1) },
        down: { icon: 'chevron-down', name: 'Next page', do: () => this.padTurn(1) },
        a: turns ? { icon: 'play', label: 'Next', name: 'Next page', do: act.next } : { icon: 'chevron-down', label: 'Further', do: () => this.padTurn(1) },
        b: { icon: 'close', label: 'Close', do: act.close },
        select: { label: 'List', name: 'Contents', do: this.facts.contents.length > 0 && (() => (this.open = 'contents')) },
        start: { label: 'Options', do: () => (this.open = 'options') }
      }
    }
  },
  watch: {
    'facts.open': {
      immediate: true,
      handler(open) {
        clearTimeout(this.hello)
        this.fresh = !!open
        this.open = ''
        if (open) this.hello = setTimeout(() => (this.fresh = false), HELLO)
      }
    },
    open(now) {
      if (now === 'contents') this.$nextTick(() => this.$refs.contents?.$el.querySelector('.on')?.scrollIntoView({ block: 'center' }))
    }
  },
  beforeDestroy() {
    clearTimeout(this.hello)
  },
  methods: {
    // A page of a PDF can be higher than the display, and a mobi always is
    padTurn(way) {
      const long = ['mobi', 'pdf'].includes(this.facts.kind)
      const page = long && [...this.$el.querySelectorAll('.p2-read-page *')].find((e) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY))
      if (page) {
        const before = page.scrollTop
        page.scrollBy({ top: way * page.clientHeight * 0.8, behavior: 'smooth' })
        if (this.facts.kind === 'mobi' || (way > 0 ? before + page.clientHeight < page.scrollHeight - 4 : before > 4)) return
      }
      if (way > 0) this.act.next()
      else this.act.previous()
    },
    go(id) {
      this.open = ''
      this.act.go(id)
    },
    flipBooks
  }
}
</script>
