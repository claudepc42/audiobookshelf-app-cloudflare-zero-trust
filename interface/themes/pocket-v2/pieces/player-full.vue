<template>
  <div class="p2-full" :class="{ 'p2-hold': facts.locked, 'p2-wait': facts.waiting }" @touchstart.passive="touch" @touchend.passive="release" @touchcancel="letGo">
    <div class="p2-full-screen">
      <div class="p2-leds">
        <button v-if="facts.syncFailed" type="button" class="p2-led p2-led-bad" @click="act.explainSync()"><i />Not saved</button>
        <span v-else class="p2-led p2-led-good"><i />Power</span>
        <span class="p2-grow" />
        <span v-if="facts.locked" class="p2-led p2-led-warn"><i />Hold</span>
      </div>
      <div ref="lcd" class="p2-lcd">
        <div class="p2-full-bar">
          <span><button type="button" class="p2-ib" aria-label="Make it small" @click="act.collapse()"><px-icon n="chevron-down" :s="28" /></button></span>
          <b>{{ from }}</b>
          <span>
            <button v-if="facts.canCast" type="button" class="p2-ib" :class="{ 'p2-blink': facts.casting }" :aria-label="facts.casting ? 'Stop casting' : 'Cast'" @click="act.cast()"><px-icon n="cast" /></button>
            <button type="button" class="p2-ib" aria-label="Options" @click="showMore"><px-icon n="dots" :s="26" /></button>
          </span>
        </div>
        <px-scene ref="scene" :cover="facts.cover" :open="own.picture !== 'cover'" :playing="facts.playing" :speed="facts.speed" :way="way" :marks="facts.marks" :land="land" :figure="friend ? friend.id : 1" :level="friend ? friend.level : 1" :far="friend && friend.to ? (friend.points - friend.from) / (friend.to - friend.from) : 0" @grown="seen">
          <p v-if="sleepText()" class="p2-moon"><px-icon n="moon" :s="26" />{{ sleepText() }}</p>
          <p v-if="facts.waiting" class="p2-loading">{{ $strings.MessageLoading }}</p>
        </px-scene>
        <div class="p2-now">
          <button type="button" class="p2-now-cover" aria-label="Open the book" @click="act.openBook()"><px-cover :src="facts.cover" big /></button>
          <div class="p2-now-words">
            <h1>{{ title }}</h1>
            <p><button type="button" class="p2-link" @click="act.openBook()"><span>{{ facts.chapter ? [facts.title, facts.author].filter(Boolean).join(', ') : facts.author || facts.title }}</span></button></p>
          </div>
          <px-slide :share="share" :name="byChapter ? 'Place in the chapter' : 'Place in the book'" :says="timeAt" :off="facts.locked" :by="slice" @go="goTo(stretch, $event)" />
          <div class="p2-times">
            <b>{{ passed(stretch) }}</b>
            <px-word v-if="facts.chapter" class="p2-swap" icon="swap" :word="byChapter ? 'CHAPTER' : 'BOOK'" :all="['BOOK', 'CHAPTER']" @click="act.showOnBar(byChapter ? 'book' : 'chapter')" />
            <small v-else>BOOK</small>
            <b>{{ left(stretch) }}</b>
          </div>
        </div>
        <div class="p2-dock">
          <button v-for="one in things" :key="one.id" type="button" :disabled="!one.do" :aria-label="one.name" @click="one.do()"><px-icon v-if="one.icon" :n="one.icon" :s="28" /><strong v-else>{{ one.text }}</strong><small v-if="one.count !== undefined">{{ one.count }}</small></button>
        </div>
      </div>
    </div>
    <px-pad :keys="keys" :rubbers="rubbers" />
    <theme-part name="companions"><template #facts="part"><px-know :part="part" @know="friends = $event" /></template></theme-part>
    <px-window own :open="more" title="Options" @close="more = false">
      <ul v-if="more" class="p2-picks p2-picks-signs">
        <li v-for="one in choices" :key="one.name">
          <div v-if="one.sides" class="p2-pick p2-pick-sides"><span class="p2-pick-name">{{ one.name }}</span><px-sides :name="one.name" :choices="one.sides" :value="one.value" @pick="one.do" /></div>
          <button v-else type="button" class="p2-pick" :role="one.on === undefined ? null : 'switch'" :aria-checked="one.on === undefined ? null : String(one.on)" @click="one.do()">
            <span class="p2-pick-name">{{ one.name }}</span>
            <px-flip v-if="one.on !== undefined" mini :on="one.on" />
            <i v-else><px-sprite v-if="one.sprite" :rows="one.sprite" :u="1.5" /><px-icon v-else :n="one.icon" :s="23" /></i>
          </button>
        </li>
      </ul>
    </px-window>
    <px-views :open="choosing" :cover="facts.cover" @close="choosing = false" />
  </div>
</template>

<script>
import { company } from '../ui/company'
import PxCover from '../ui/Cover.vue'
import PxFlip from '../ui/Flip.vue'
import PxIcon from '../ui/Icon.vue'
import PxKnow from '../ui/Know'
import { own } from '../ui/own'
import PxPad from '../ui/Pad.vue'
import player from '../ui/player'
import PxScene from '../ui/Scene.vue'
import PxSides from '../ui/Sides.vue'
import PxSlide from '../ui/Slide.vue'
import PxSprite from '../ui/Sprite.vue'
import { swipe } from '../ui/swipe'
import PxViews from '../ui/Views.vue'
import PxWindow from '../ui/Window.vue'
import { windows } from '../ui/windows'
import PxWord from '../ui/Word.vue'
import { clock } from '../words'
import { LANDS } from '../world/lands'
import { figureOf } from '../world/who'

export default {
  components: { PxCover, PxFlip, PxIcon, PxKnow, PxPad, PxScene, PxSides, PxSlide, PxSprite, PxViews, PxWindow, PxWord },
  mixins: [player],
  props: ['facts', 'act', 'options'],
  data: () => ({ more: false, choosing: false, friends: null, own }),
  computed: {
    // The app's own words
    from() {
      return { phone: this.$strings.LabelPlaybackLocal, server: this.$strings.LabelPlaybackDirect, converted: this.$strings.LabelPlaybackTranscode }[this.facts.from] || ''
    },
    book() {
      return { start: 0, end: this.facts.length }
    },
    // For the little guy. He walks through the chapter, also when the bar shows the whole book
    way() {
      const { title, length, chapter, position } = this.facts
      return { book: `${title} ${Math.round(length)}`, start: chapter ? chapter.start : 0, end: chapter ? chapter.end : length, position }
    },
    // The one you have picked. Otherwise every chapter has its own, and without chapters it changes every quarter of an hour
    land() {
      const picked = LANDS.findIndex(({ id }) => id === own.picture)
      if (picked >= 0) return picked
      const { title, chapter, position } = this.facts
      const first = [...(title || '')].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 7)
      return first + (chapter ? chapter.number : Math.floor(position / 900))
    },
    // An arrow key on the bar is worth half a minute
    slice() {
      return Math.min(0.1, 30 / Math.max(1, this.stretch.end - this.stretch.start))
    },
    friend() {
      return this.friends?.facts.companions.find(({ id }) => id === this.friends.facts.active)
    },
    newLevel() {
      return this.friend?.fresh ? this.friend.level : 0
    },
    speed() {
      return { id: 'speed', name: 'Speed', text: `${this.facts.speed}x`, do: this.act.showSpeed }
    },
    chapters() {
      return this.facts.chapters > 0 && { id: 'chapters', name: 'Chapters', icon: 'bullets', count: this.facts.chapters, do: this.act.showChapters }
    },
    past() {
      return { id: 'history', name: 'History', icon: 'rewind', do: this.act.showHistory }
    },
    // The dark bar below. On its side, what the case has no button for is on the case as well. "Hold" leaves all of it as it is: it
    // is only there so that nobody loses their place
    things() {
      const { facts, act } = this
      return [facts.bookmarks !== null && { id: 'marks', name: 'Bookmarks', icon: 'bookmark', count: facts.bookmarks, do: act.showBookmarks }, this.past, this.speed, { id: 'sleep', name: this.$strings.LabelSleepTimer, icon: 'moon', do: act.showSleepTimer }, this.chapters].filter(Boolean)
    },
    rubbers() {
      return [this.speed, this.chapters, this.past].filter(Boolean)
    },
    choices() {
      const { facts, act } = this
      const close = (run) => () => {
        this.more = false
        run()
      }
      const sides = [
        { id: 'book', name: 'Book' },
        { id: 'chapter', name: 'Chapter' }
      ]
      return [
        { name: 'Hold (lock the buttons)', on: !!facts.locked, do: act.lock },
        // Also without chapters, as in the app: it counts for the next book that has some
        { name: 'Bar and times', sides, value: facts.barShows === 'chapter' || facts.bothBars ? 'chapter' : 'book', do: act.showOnBar },
        { name: 'Times follow the speed', on: !!facts.timesFollowSpeed, do: act.timesFollowSpeed },
        { name: 'Choose your character', sprite: figureOf(this.friend ? this.friend.id : 1).icon, do: close(() => (company.open = true)) },
        { name: 'Picture on top', icon: 'image', do: close(() => (this.choosing = true)) },
        facts.hasHistoryPage && { name: 'All of the history', icon: 'rewind', do: close(act.openHistoryPage) },
        { name: 'About the book', icon: 'info-box', do: close(act.openBook) },
        { name: 'Close the player', icon: 'power', do: close(act.close) }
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
        b: { icon: 'bookmark', label: 'Bookmark', do: facts.bookmarks !== null && act.showBookmarks },
        select: { label: `Sleep ${this.sleepText()}`, name: this.$strings.LabelSleepTimer, do: act.showSleepTimer },
        start: { label: 'Options', do: this.showMore }
      }
    }
  },
  watch: {
    // Shown once, as soon as you can see it
    newLevel: {
      immediate: true,
      handler(level) {
        if (level) this.$nextTick(() => this.$refs.scene?.evolve(`LEVEL ${level}!`))
      }
    }
  },
  mounted() {
    // Windows are higher while it is there, see theme.css
    document.documentElement.classList.add('p2-big')
  },
  beforeDestroy() {
    document.documentElement.classList.remove('p2-big')
  },
  methods: {
    // Only when it has been played to the end
    seen() {
      if (this.friend?.fresh) this.friends.act.seen(this.friend.id)
    },
    showMore() {
      this.more = !this.more
    },
    /* Pulled down, it gets small again. Not while a window is open, not by the handle of the bar, not by somebody you have picked up,
       and not while there is still something further up on the display */
    touch({ target, touches, timeStamp }) {
      const own = target.closest('.p2-slide-grip, .p2-world-hold')
      const [{ clientX: x, clientY: y }] = touches
      this.touched = touches.length > 1 || windows.open.length || own || this.$refs.lcd.scrollTop > 0 ? null : { x, y, when: timeStamp }
    },
    letGo() {
      this.touched = null
    },
    release({ changedTouches: [{ clientX: x, clientY: y }], timeStamp }) {
      const { touched } = this
      this.letGo()
      if (touched && swipe(touched, { x, y, when: timeStamp }) === 'down') this.act.collapse()
    },
    timeAt(share) {
      return clock(((this.stretch.end - this.stretch.start) * share) / this.pace)
    },
    goTo({ start, end }, share) {
      if (!this.facts.locked) this.act.seek(start + (end - start) * share)
    }
  }
}
</script>
