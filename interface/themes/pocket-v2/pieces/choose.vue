<template>
  <px-window :open="facts.open" :title="facts.title || facts.about || 'Pick one'" @close="act.close()"><px-pick :options="options_" @pick="act.pick($event)" /></px-window>
</template>

<script>
import PxPick from '../ui/Pick.vue'
import PxWindow from '../ui/Window.vue'

// The app's symbols, and what they are here. Every line has its own
const LIKE = { history: 'rewind', beenhere: 'check', backspace: 'undo', playlist_add: 'list-plus', playlist_remove: 'trash', send: 'share', rss_feed: 'rss', folder: 'file', delete: 'trash', delete_forever: 'trash', play_arrow: 'solid', language: 'globe', info: 'info-box', check_box: 'checkbox-on', check_box_outline_blank: 'checkbox', lock: 'power', lock_open: 'power', close: 'close' }

export default {
  components: { PxPick, PxWindow },
  props: ['facts', 'act', 'options'],
  computed: {
    options_() {
      return this.facts.options.map((one) => ({ ...one, icon: LIKE[one.icon] || '' }))
    }
  }
}
</script>
