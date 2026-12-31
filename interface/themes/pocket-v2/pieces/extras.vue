<template>
  <!-- What you hold in your hand, on every screen. While something plays, the buttons are the player. Otherwise they belong to a
       screen that wants them, such as the reader, or they are for getting around, and A goes on with the last book -->
  <div class="p2-hand" :class="{ 'p2-hand-low': away }" @pointerdown="gripTake" @click.capture="gripPress" @dragstart.prevent>
    <button type="button" class="p2-grip" :aria-label="low ? 'Show the buttons' : 'Hide the buttons'" :aria-expanded="String(!low)" @click="show(low)"><i /><i /></button>
    <theme-part name="player-mini" />
    <div class="p2-idle">
      <theme-part name="in-progress"><template #facts="part"><px-know :part="part" @know="books = $event" /></template></theme-part>
      <theme-part name="tabs"><template #facts="part"><px-know :part="part" @know="tabs = $event" /></template></theme-part>
      <px-strip v-if="pad.strip" :cover="pad.strip.cover" :title="pad.strip.title" :pct="pad.strip.pct" :name="pad.strip.name" @press="pad.strip.do()">{{ pad.strip.text }}<template v-if="pad.strip.pct !== null"><br />{{ Math.round(pad.strip.pct) }}%</template></px-strip>
      <px-strip v-else :low="away" :cover="last ? last.cover : ''" :title="last ? last.title : 'No book started yet'" :pct="last ? last.percent : 0" :name="last ? `Open ${last.title}` : 'Nothing to go on with'" :left="last ? `${Math.round(last.percent)}%` : ''" :back="{ seconds: facts.backSeconds, name: `Back ${facts.backSeconds} seconds` }" :play="last ? { icon: last.canListen ? 'solid' : keys.a.icon, name: keys.a.label, do: keys.a.do } : null" @press="last && books.act.open(last.id)">
        <template v-if="last">PRESS A<br />{{ Math.round(last.percent) }}%</template>
      </px-strip>
      <px-pad :keys="pad.keys || (pad.walk ? { ...keys, ...pad.walk } : keys)" />
    </div>
    <!-- Always here, so that somebody goes along as long as this theme is on -->
    <theme-part name="companions"><template #facts="part"><px-know :part="part" @know="friends = $event" /></template></theme-part>
    <px-window own :open="company.open" title="Choose your character" @close="company.open = false"><theme-part name="companions" /></px-window>
  </div>
</template>

<script>
import { company } from '../ui/company'
import grip from '../ui/Grip'
import PxKnow from '../ui/Know'
import { pad } from '../ui/pad'
import PxPad from '../ui/Pad.vue'
import { turnPage } from '../ui/screen'
import PxStrip from '../ui/Strip.vue'
import PxWindow from '../ui/Window.vue'

export default {
  components: { PxKnow, PxPad, PxStrip, PxWindow },
  mixins: [grip],
  props: ['facts', 'act', 'options'],
  // What the books in progress and the tabs know. They are not drawn here
  data: () => ({ books: null, tabs: null, friends: null, company, pad }),
  computed: {
    friend() {
      return this.friends?.facts.companions.find(({ id }) => id === this.friends.facts.active)
    },
    last() {
      return this.books?.facts.books[0]
    },
    keys() {
      const { last, books, tabs } = this
      const all = tabs?.facts.tabs || []
      const here = all.findIndex((tab) => tab.here)
      const library = all.find((tab) => tab.id === 'library')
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
        start: { label: 'Library', do: () => (library ? tabs.act.go(library.id) : null) }
      }
    }
  },
  watch: {
    // Also stands on the trail of a series, and among the settings
    friend: {
      immediate: true,
      handler(friend) {
        company.active = friend?.id || 1
        company.level = friend?.level || 1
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
