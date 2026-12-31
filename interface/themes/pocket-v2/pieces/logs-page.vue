<template>
  <!-- The other side of the display: light on dark, as if you had found the secret menu -->
  <div class="p2-debug">
    <div class="p2-debug-tools">
      <px-word :main="!bad" :word="$strings.LabelAll" :aria-pressed="String(!bad)" @click="bad = false" />
      <px-word :main="bad" :word="`Errors ${errors.length}`" :aria-pressed="String(bad)" @click="bad = true" />
      <span class="p2-grow" />
      <button type="button" class="p2-ib" :aria-label="facts.masked ? 'Show addresses' : 'Hide addresses'" @click="act.mask()"><px-icon :n="facts.masked ? 'eye-off' : 'eye'" /></button>
      <button type="button" class="p2-ib" :aria-label="facts.copied ? 'Copied' : 'Copy'" @click="act.copy()"><px-icon :n="facts.copied ? 'check' : 'copy'" /></button>
      <button type="button" class="p2-ib" aria-label="Share" @click="act.share()"><px-icon n="share" /></button>
      <button type="button" class="p2-ib" :aria-label="$strings.LabelMore" @click="more = true"><px-icon n="dots" /></button>
    </div>
    <div ref="lines" class="p2-debug-lines p2-scroll" @scroll.passive="look">
      <div v-if="shown.length < lines.length" class="p2-framed"><button type="button" class="p2-frame" @click="many += MORE"><span>Older ones</span><px-icon n="chevron-up" :s="20" /></button></div>
      <p v-for="one in shown" :key="one.id" :data-entry="one.id" :class="{ bad: one.level === 'error' }"><small>{{ time(one.when) }} {{ one.tag }}</small>{{ one.text }}</p>
      <p v-if="!lines.length">{{ facts.loading ? 'LOADING...' : bad ? 'NO ERRORS.' : 'NOTHING WRITTEN DOWN YET.' }}</p>
      <p class="p2-prompt">READY.<i /></p>
    </div>
    <px-window own :open="more" :title="$strings.ButtonLogs" @close="more = false"><px-pick :options="[{ id: 'clear', name: 'Clear the logs', icon: 'trash' }]" @pick="clear" /></px-window>
  </div>
</template>

<script>
import { ask } from '@/interface/kit'
import PxIcon from '../ui/Icon.vue'
import PxPick from '../ui/Pick.vue'
import PxWindow from '../ui/Window.vue'
import PxWord from '../ui/Word.vue'

// How many lines are drawn at first, and how many come with each press
const MORE = 200

export default {
  components: { PxIcon, PxPick, PxWindow, PxWord },
  props: ['facts', 'act', 'options'],
  data: () => ({ MORE, many: MORE, bad: false, more: false }),
  computed: {
    errors() {
      return this.facts.lines.filter(({ level }) => level === 'error')
    },
    lines() {
      return this.bad ? this.errors : this.facts.lines
    },
    shown() {
      return this.lines.slice(-this.many)
    }
  },
  watch: {
    'lines.length'() {
      if (this.atEnd !== false) this.$nextTick(this.down)
    },
    bad() {
      this.$nextTick(this.down)
    }
  },
  mounted() {
    this.down()
  },
  methods: {
    async clear() {
      this.more = false
      if (await ask({ title: 'Clear the logs?', yes: 'Clear' })) this.act.clear()
    },
    // Twice: how high the lines are is only known once they have been drawn
    down() {
      const { lines } = this.$refs
      const go = () => lines && (lines.scrollTop = lines.scrollHeight)
      go()
      requestAnimationFrame(() => requestAnimationFrame(go))
    },
    // It follows the newest line, unless you have gone up to read
    look({ target }) {
      this.atEnd = target.scrollTop + target.clientHeight > target.scrollHeight - 30
    },
    time: (when) => new Date(when).toLocaleString([], { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).replace(',', '')
  }
}
</script>
