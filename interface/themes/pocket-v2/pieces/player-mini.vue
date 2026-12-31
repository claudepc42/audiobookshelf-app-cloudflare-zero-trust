<template>
  <div class="p2-mini" :class="{ 'p2-hold': facts.locked, 'p2-wait': facts.waiting }">
    <px-strip :low="pad.away" :cover="facts.cover" :title="facts.syncFailed ? 'SYNC FAILED!' : title" :pct="share * 100" name="Open the big player" :left="facts.locked ? 'HOLD' : left(stretch)" :back="{ seconds: facts.backSeconds, name: keys.left.name, do: keys.left.do }" :play="{ icon: facts.playing ? 'pause-solid' : 'solid', name: keys.a.label, do: act.playPause }" @press="act.openFull()">
      <template v-if="facts.locked">HOLD<br />{{ left(stretch) }}</template>
      <template v-else>{{ passed(stretch) }}<br />{{ left(stretch) }}</template>
      <template #over><button v-if="facts.syncFailed" type="button" class="p2-alarm" aria-label="What went wrong?" @click="act.explainSync()">!</button></template>
    </px-strip>
    <px-pad :keys="keys" />
  </div>
</template>

<script>
import { pad } from '../ui/pad'
import PxPad from '../ui/Pad.vue'
import player from '../ui/player'
import { turnPage } from '../ui/screen'
import PxStrip from '../ui/Strip.vue'

export default {
  components: { PxPad, PxStrip },
  mixins: [player],
  props: ['facts', 'act', 'options'],
  data: () => ({ pad }),
  created() {
    this.up = () => this.act.openFull()
    pad.up = this.up
  },
  beforeDestroy() {
    // The next one may be there already
    if (pad.up === this.up) pad.up = null
  },
  computed: {
    keys() {
      const { facts, act } = this
      const free = !facts.locked
      const { up, down } = pad.walk || {}
      return {
        up: up || { icon: 'chevron-up', name: 'Page up', do: () => turnPage(-1) },
        down: down || { icon: 'chevron-down', name: 'Page down', do: () => turnPage(1) },
        left: { text: facts.backSeconds, name: `Back ${facts.backSeconds} seconds`, do: free && act.jumpBack },
        right: { text: facts.forwardSeconds, name: `Forward ${facts.forwardSeconds} seconds`, do: free && act.jumpForward },
        a: { icon: facts.playing ? 'pause-solid' : 'play', label: facts.playing ? 'Pause' : 'Play', do: act.playPause },
        b: { icon: 'bookmark', label: 'Bookmark', do: free && facts.bookmarks !== null && act.showBookmarks },
        select: { label: `Sleep ${this.sleepText()}`, name: this.$strings.LabelSleepTimer, do: free && act.showSleepTimer },
        start: { label: 'Player', name: 'Open the big player', do: act.openFull }
      }
    }
  }
}
</script>
