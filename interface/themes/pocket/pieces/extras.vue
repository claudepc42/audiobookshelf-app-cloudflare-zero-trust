<template>
  <!-- What you hold in your hand, on every screen. While something plays, the buttons are the player. Otherwise they are for
       getting around, and A goes on with the last book -->
  <div class="pk-hand">
    <theme-part name="player-mini" />
    <div class="pk-idle">
      <theme-part name="in-progress"><template #facts="part"><px-know :part="part" @know="books = $event" /></template></theme-part>
      <theme-part name="tabs"><template #facts="part"><px-know :part="part" @know="tabs = $event" /></template></theme-part>
      <px-strip :cover="last ? last.cover : ''" :title="last ? last.title : 'No book started yet'" :pct="last ? last.percent : 0" :name="last ? `Open ${last.title}` : 'Nothing to go on with'" @press="last && books.act.open(last.id)">
        <template v-if="last">PRESS A<br />{{ Math.round(last.percent) }}%</template>
      </px-strip>
      <px-pad :keys="keys" />
    </div>
  </div>
</template>

<script>
import PxKnow from '../ui/Know'
import PxPad from '../ui/Pad.vue'
import { turnPage } from '../ui/screen'
import PxStrip from '../ui/Strip.vue'

export default {
  components: { PxKnow, PxPad, PxStrip },
  props: ['facts', 'act', 'options'],
  // What the books in progress and the tabs know. They are not drawn here
  data: () => ({ books: null, tabs: null }),
  computed: {
    last() {
      return this.books?.facts.books[0]
    },
    keys() {
      const { last, books, tabs } = this
      const all = tabs?.facts.tabs || []
      const here = all.findIndex((tab) => tab.here)
      const next = (step) => {
        const tab = all[here < 0 ? 0 : (here + step + all.length) % all.length]
        return tab && { icon: step < 0 ? 'chevron-left' : 'chevron-right', name: tab.name, do: () => tabs.act.go(tab.id) }
      }
      return {
        up: { icon: 'chevron-up', name: 'Page up', do: () => turnPage(-1) },
        down: { icon: 'chevron-down', name: 'Page down', do: () => turnPage(1) },
        left: next(-1),
        right: next(1),
        a: last && this.goOn(last),
        b: last && { icon: 'info-box', label: 'About it', do: () => books.act.open(last.id) },
        select: { label: 'Home', do: () => (all[0] ? tabs.act.go(all[0].id) : null) },
        start: { label: 'Library', do: () => (all[1] ? tabs.act.go(all[1].id) : null) }
      }
    }
  },
  methods: {
    goOn({ id, canListen, canRead }) {
      const { act } = this.books
      if (canListen) return { icon: 'play', label: 'Go on', do: () => act.continue(id) }
      if (canRead) return { icon: 'book-open', label: 'Read', do: () => act.read(id) }
      return { icon: 'chevron-right', label: 'Open', do: () => act.open(id) }
    }
  }
}
</script>
