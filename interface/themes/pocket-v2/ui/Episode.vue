<template>
  <!-- One episode in a list. The first button takes the room that is left, so nothing moves when it says something else -->
  <li class="p2-episode" :class="{ on: one.playing }" :data-entry="one.id">
    <button type="button" class="p2-episode-main" @click="$emit('do', 'open', one.id)">
      <b>{{ one.title }}</b>
      <small>{{ line }}</small>
      <span v-if="one.text" class="p2-episode-text">{{ one.text }}</span>
      <px-bar v-if="one.percent > 0 && !one.finished" :pct="one.percent" :n="20" />
    </button>
    <button v-if="one.podcast" type="button" class="p2-link" @click="$emit('do', 'openPodcast', one.id)">{{ one.podcast }}</button>
    <div class="p2-btns p2-btns-episode">
      <px-button wide small :icon="one.playing ? 'pause-solid' : 'solid'" :word="play" @click="$emit('do', 'play', one.id)" />
      <px-button v-if="one.canDownload && one.downloading" small class="p2-btn-far" :word="`${one.downloaded || 0}%`" disabled aria-label="Downloading" />
      <px-button v-else-if="one.canDownload" small icon="download" :aria-label="$strings.LabelDownload" @click="$emit('do', 'download', one.id)" />
      <px-button v-if="one.inPlaylists" small line icon="list-plus" :aria-label="$strings.LabelAddToPlaylist" @click="$emit('do', 'addToPlaylist', one.id)" />
      <px-button small :line="!one.finished" icon="check" :disabled="one.saving" :aria-label="one.finished ? 'Mark as not finished' : $strings.MessageMarkAsFinished" :aria-pressed="String(one.finished)" @click="$emit('do', 'toggleFinished', one.id)" />
    </div>
  </li>
</template>

<script>
import { day, span } from '../words'
import PxBar from './Bar.vue'
import PxButton from './Button.vue'

export default {
  name: 'PxEpisode',
  components: { PxBar, PxButton },
  props: { one: { type: Object, required: true } },
  computed: {
    line() {
      const { season, number, type, published, seconds } = this.one
      return [season && `S${season}`, number && `E${number}`, type, published && day(published), seconds && span(seconds)].filter(Boolean).join('  ')
    },
    play() {
      const { playing, starting, onPhone, secondsLeft } = this.one
      if (playing) return this.$strings.ButtonPause
      if (starting) return this.$strings.MessageLoading
      const word = onPhone ? this.$strings.ButtonPlay : this.$strings.ButtonStream
      return secondsLeft ? `${word} ${span(secondsLeft)}` : word
    }
  }
}
</script>
