<template>
  <!-- Drawn like the app draws it, in the colors and the letters of the display. The places lead back into the book: they have the
       dotted line, and it asks first -->
  <div class="p2-page p2-past">
    <h1>History for {{ facts.title }}</h1>
    <p v-if="!facts.events.length" class="p2-note p2-note-big">No History</p>
    <template v-for="(one, i) in facts.events">
      <h2 v-if="!i || facts.events[i - 1].day !== one.day" :key="`day ${one.id}`">{{ one.day }}</h2>
      <div :key="one.id" class="p2-past-line" :data-entry="one.id">
        <small>{{ time(one.when) }}</small>
        <span class="material-symbols fill" aria-hidden="true">{{ ICONS[one.what] || 'info' }}</span>
        <b>{{ one.what }}</b>
        <span v-if="one.saved !== null" class="material-symbols p2-past-sign" :aria-label="one.saved ? 'Saved on the server' : 'Not saved on the server'">{{ one.saved ? 'cloud_done' : 'error_outline' }}</span>
        <small v-if="one.times > 1">+{{ one.times - 1 }}</small>
        <button type="button" class="p2-link" :aria-label="`${one.what}, go to ${full(one.position)}`" @click="go(one)">{{ full(one.position) }}</button>
      </div>
    </template>
  </div>
</template>

<script>
import { ask } from '@/interface/kit'
import { clock } from '../words'

const two = (n) => String(n).padStart(2, '0')
const ICONS = { Play: 'play_circle', Pause: 'pause_circle', Stop: 'stop_circle', Save: 'sync', Seek: 'commit', Sync: 'cloud_download' }

export default {
  props: ['facts', 'act', 'options'],
  data: () => ({ ICONS }),
  methods: {
    // 16:05, the way the app writes it on this page
    time(when) {
      const date = new Date(when)
      return `${two(date.getHours())}:${two(date.getMinutes())}`
    },
    // 00:01:21
    full(seconds) {
      const s = Math.round(seconds || 0)
      return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map(two).join(':')
    },
    async go({ id, position }) {
      const text = this.$getString('MessageConfirmPlaybackTime', [this.facts.title, clock(Math.floor(position))])
      if (await ask({ title: this.$strings.HeaderConfirm, text })) this.act.go(id)
    }
  }
}
</script>
