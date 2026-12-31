<template>
  <div class="pk-full" :class="{ 'pk-hold': facts.locked, 'pk-wait': facts.waiting }">
    <div class="pk-full-screen">
      <div class="pk-leds"><span class="pk-led" :class="facts.syncFailed ? 'pk-led-bad' : 'pk-led-good'"><i />{{ facts.syncFailed ? 'Not saved' : 'Power' }}</span><span class="pk-grow" /><span v-if="facts.locked" class="pk-led pk-led-warn"><i />Hold</span></div>
      <div class="pk-lcd">
        <div class="pk-bar">
          <button type="button" class="pk-ib" aria-label="Make it small" @click="act.collapse()"><px-icon n="chevron-down" :s="28" /></button>
          <span class="pk-from">{{ from }}</span>
          <button v-if="facts.canCast" type="button" class="pk-ib" :class="{ 'pk-blink': facts.casting }" :aria-label="facts.casting ? 'Stop casting' : 'Cast'" @click="act.cast()"><px-icon n="cast" /></button>
          <span v-else class="pk-ib" />
        </div>
        <px-scene :cover="facts.cover" :share="share" :running="facts.playing" :says="timeAt" @go="goTo(stretch, $event)">
          <p v-if="sleepText()" class="pk-moon"><px-icon n="moon" :s="26" />{{ sleepText() }}</p>
          <p v-if="facts.waiting" class="pk-loading">Loading...</p>
        </px-scene>
        <p class="pk-times"><b>{{ passed(stretch) }}</b><small>{{ byChapter ? 'CHAPTER' : 'BOOK' }}</small><b>{{ left(stretch) }}</b></p>
        <div class="pk-now">
          <button type="button" class="pk-now-cover" aria-label="Open the book" @click="act.openBook()"><px-cover :src="facts.cover" big /></button>
          <div>
            <h1>{{ title }}</h1>
            <p>{{ facts.chapter ? `${facts.title}, ` : '' }}{{ facts.author }}</p>
          </div>
        </div>
        <button v-if="byChapter && facts.bothBars" type="button" class="pk-whole" aria-label="Where you are in the book" @click="goInBook">
          <px-bar :pct="whole * 100" :n="28" />
          <span class="pk-times"><b>{{ passed(book) }}</b><small>BOOK</small><b>{{ left(book) }}</b></span>
        </button>
        <div class="pk-cmds">
          <button v-for="one in commands" :key="one.id" type="button" class="pk-cmd" :disabled="one.off" @click="one.do()">{{ one.name }} <span v-if="one.value !== undefined">{{ one.value }}</span></button>
        </div>
      </div>
    </div>
    <px-pad :keys="keys" />
    <px-window :open="more" title="Options" @close="more = false">
      <ul class="pk-picks">
        <li v-for="one in more ? switches : []" :key="one.name">
          <button type="button" class="pk-pick" :role="one.on === undefined ? null : 'switch'" :aria-checked="one.on === undefined ? null : String(one.on)" @click="one.do()"><span class="pk-pick-name">{{ one.name }}</span><small v-if="one.on !== undefined">{{ one.on ? 'ON' : 'OFF' }}</small></button>
        </li>
      </ul>
    </px-window>
  </div>
</template>

<script>
import PxBar from '../ui/Bar.vue'
import PxCover from '../ui/Cover.vue'
import PxIcon from '../ui/Icon.vue'
import PxPad from '../ui/Pad.vue'
import player from '../ui/player'
import PxScene from '../ui/Scene.vue'
import PxWindow from '../ui/Window.vue'
import { clock } from '../words'

export default {
  components: { PxBar, PxCover, PxIcon, PxPad, PxScene, PxWindow },
  mixins: [player],
  props: ['facts', 'act', 'options'],
  data: () => ({ more: false }),
  computed: {
    from() {
      return { phone: 'ON THIS PHONE', server: 'FROM THE SERVER', converted: 'CONVERTED' }[this.facts.from] || ''
    },
    book() {
      return { start: 0, end: this.facts.length }
    },
    whole() {
      return this.shareOf(this.book)
    },
    commands() {
      const { facts, act } = this
      const off = facts.locked
      return [
        { id: 'speed', name: 'SPEED', value: `${facts.speed}x`, do: act.showSpeed },
        { id: 'sleep', name: 'SLEEP', value: this.sleepText() || 'OFF', off, do: act.showSleepTimer },
        facts.bookmarks !== null && { id: 'marks', name: 'MARKS', value: facts.bookmarks, off, do: act.showBookmarks },
        facts.chapters > 0 && { id: 'chapters', name: 'CHAPTERS', value: facts.chapters, do: act.showChapters },
        { id: 'history', name: 'HISTORY', do: act.showHistory },
        facts.syncFailed ? { id: 'sync', name: 'NOT SAVED', do: act.explainSync } : { id: 'options', name: 'OPTIONS', do: this.showMore }
      ].filter(Boolean)
    },
    switches() {
      const { facts, act } = this
      const close = (run) => () => {
        this.more = false
        run()
      }
      return [
        { name: 'Hold (lock the buttons)', on: !!facts.locked, do: act.lock },
        { name: 'Bar for the chapter', on: facts.barShows === 'chapter' || !!facts.bothBars, do: act.chapterBar },
        { name: 'Bar for the book', on: facts.barShows === 'book' || !!facts.bothBars, do: act.bookBar },
        { name: 'Times follow the speed', on: !!facts.timesFollowSpeed, do: act.timesFollowSpeed },
        facts.hasHistoryPage && { name: 'All of the history', do: close(act.openHistoryPage) },
        { name: 'About the book', do: close(act.openBook) },
        { name: 'Close the player', do: close(act.close) }
      ].filter(Boolean)
    },
    keys() {
      const { facts, act } = this
      const free = !facts.locked
      return {
        up: { text: 'CH', name: 'Start of the chapter', do: free && act.previousChapter },
        down: { text: 'CH', name: 'Next chapter', do: free && facts.hasNext && act.nextChapter },
        left: { text: facts.backSeconds, name: `Back ${facts.backSeconds} seconds`, do: free && act.jumpBack },
        right: { text: facts.forwardSeconds, name: `Forward ${facts.forwardSeconds} seconds`, do: free && act.jumpForward },
        a: { icon: facts.playing ? 'pause-solid' : 'play', label: facts.playing ? 'Pause' : 'Play', do: act.playPause },
        b: { icon: 'bookmark', label: 'Bookmark', do: free && facts.bookmarks !== null && act.showBookmarks },
        select: { label: `Sleep ${this.sleepText()}`, name: 'Sleep timer', do: free && act.showSleepTimer },
        start: { label: 'Options', do: this.showMore }
      }
    }
  },
  methods: {
    showMore() {
      this.more = !this.more
    },
    timeAt(share) {
      return clock(((this.stretch.end - this.stretch.start) * share) / this.pace)
    },
    goTo({ start, end }, share) {
      if (!this.facts.locked) this.act.seek(start + (end - start) * share)
    },
    goInBook(event) {
      const place = event.currentTarget.getBoundingClientRect()
      this.goTo(this.book, Math.max(0, Math.min(1, (event.clientX - place.left) / place.width)))
    }
  }
}
</script>
