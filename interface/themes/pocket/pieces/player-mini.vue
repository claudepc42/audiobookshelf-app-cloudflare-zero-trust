<template>
  <div class="pk-mini" :class="{ 'pk-hold': facts.locked, 'pk-wait': facts.waiting }">
    <px-strip :cover="facts.cover" :title="facts.syncFailed ? 'SYNC FAILED!' : title" :pct="share * 100" name="Open the big player" @press="act.openFull()">
      <template v-if="facts.locked">HOLD<br />{{ left(stretch) }}</template>
      <template v-else>{{ passed(stretch) }}<br />{{ left(stretch) }}</template>
      <template #over><button v-if="facts.syncFailed" type="button" class="pk-alarm" aria-label="What went wrong?" @click="act.explainSync()">!</button></template>
    </px-strip>
    <px-pad :keys="keys" />
  </div>
</template>

<script>
import PxPad from '../ui/Pad.vue'
import player from '../ui/player'
import { turnPage } from '../ui/screen'
import PxStrip from '../ui/Strip.vue'

export default {
  components: { PxPad, PxStrip },
  mixins: [player],
  props: ['facts', 'act', 'options'],
  computed: {
    keys() {
      const { facts, act } = this
      const free = !facts.locked
      return {
        up: { icon: 'chevron-up', name: 'Page up', do: () => turnPage(-1) },
        down: { icon: 'chevron-down', name: 'Page down', do: () => turnPage(1) },
        left: { text: facts.backSeconds, name: `Back ${facts.backSeconds} seconds`, do: free && act.jumpBack },
        right: { text: facts.forwardSeconds, name: `Forward ${facts.forwardSeconds} seconds`, do: free && act.jumpForward },
        a: { icon: facts.playing ? 'pause-solid' : 'play', label: facts.playing ? 'Pause' : 'Play', do: act.playPause },
        b: { icon: 'bookmark', label: 'Bookmark', do: free && facts.bookmarks !== null && act.showBookmarks },
        select: { label: `Sleep ${this.sleepText()}`, name: 'Sleep timer', do: free && act.showSleepTimer },
        start: { label: 'Player', name: 'Open the big player', do: act.openFull }
      }
    }
  }
}
</script>
