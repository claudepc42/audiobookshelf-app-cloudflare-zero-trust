<template>
  <li class="pk-episode" :class="{ on: one.playing }" :data-entry="one.id">
    <button type="button" class="pk-episode-main" @click="$emit('do', 'open', one.id)">
      <b>{{ one.title }}</b>
      <small>{{ line }}</small>
      <span v-if="one.text" class="pk-episode-text">{{ one.text }}</span>
      <px-bar v-if="one.percent > 0 && !one.finished" :pct="one.percent" :n="20" />
    </button>
    <button v-if="one.podcast" type="button" class="pk-link" @click="$emit('do', 'openPodcast', one.id)">{{ one.podcast }}</button>
    <div class="pk-cmds pk-cmds-bare">
      <button type="button" class="pk-cmd" :class="{ on: !one.finished }" @click="$emit('do', 'play', one.id)">{{ one.playing ? 'Pause' : one.starting ? 'Loading' : one.secondsLeft ? `Play ${span(one.secondsLeft)}` : 'Play' }}</button>
      <button type="button" class="pk-cmd" :disabled="one.saving" @click="$emit('do', 'toggleFinished', one.id)">{{ one.finished ? 'CLEAR!' : 'Mark done' }}</button>
      <button v-if="one.inPlaylists" type="button" class="pk-cmd" @click="$emit('do', 'addToPlaylist', one.id)">+ List</button>
      <button v-if="one.canDownload && !one.downloading" type="button" class="pk-cmd" @click="$emit('do', 'download', one.id)">Save</button>
      <span v-else-if="one.downloading" class="pk-cmd pk-cmd-said">Saving</span>
      <span v-else-if="one.onPhone" class="pk-cmd pk-cmd-said">Saved</span>
    </div>
  </li>
</template>

<script>
import { day, span } from '../words'
import PxBar from './Bar.vue'

export default {
  name: 'PxEpisode',
  components: { PxBar },
  props: { one: { type: Object, required: true } },
  computed: {
    line() {
      const { season, number, type, published, seconds } = this.one
      return [season && `S${season}`, number && `E${number}`, type, published && day(published), seconds && span(seconds)].filter(Boolean).join('  ')
    }
  },
  methods: { span }
}
</script>
