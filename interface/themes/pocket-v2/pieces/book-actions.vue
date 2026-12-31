<template>
  <!-- A podcast has the full buttons, a book the words with corners -->
  <div v-if="facts.kind === 'podcast'" class="p2-btns">
    <px-button v-if="facts.canPlay" wide :icon="facts.playing ? 'pause-solid' : 'solid'" :word="facts.playing ? $strings.ButtonPause : facts.starting ? $strings.MessageLoading : $strings.ButtonNextEpisode" @click="act.play()" />
    <px-button v-if="facts.canPlay || facts.canRead" icon="dots" aria-label="Options" @click="act.more()" />
    <px-button v-if="facts.missing && !facts.canPlay && !facts.canRead" wide icon="skull" word="Files missing" @click="act.explainMissing()" />
  </div>
  <div v-else class="p2-words p2-words-alone" :class="{ 'p2-words-four': facts.canPlay && facts.canRead && facts.canDownload }">
    <px-word v-if="facts.canPlay" key="play" main :word="play" :all="[$strings.ButtonStream, $strings.ButtonPlay, $strings.ButtonPause, $strings.MessageLoading]" @click="act.play()" />
    <px-word v-if="facts.canRead" key="read" :main="!facts.canPlay" :word="facts.canPlay ? $strings.ButtonRead : `${$strings.ButtonRead} ${facts.format}`" @click="act.read()" />
    <px-word v-if="facts.canDownload && facts.downloading" key="arriving" :word="`${Math.round(facts.downloaded || 0)}%`" :all="[$strings.LabelDownload]" to="/downloading" />
    <px-word v-else-if="facts.canDownload" key="download" :word="$strings.LabelDownload" @click="act.download()" />
    <px-word v-if="facts.missing && !facts.canPlay && !facts.canRead" key="missing" main icon="skull" word="Files missing" @click="act.explainMissing()" />
    <px-word v-if="facts.canPlay || facts.canRead" key="options" word="Options" @click="act.more()" />
  </div>
</template>

<script>
import PxButton from '../ui/Button.vue'
import PxWord from '../ui/Word.vue'

export default {
  components: { PxButton, PxWord },
  props: ['facts', 'act', 'options'],
  computed: {
    play() {
      const { playing, starting, onPhone } = this.facts
      if (playing) return this.$strings.ButtonPause
      if (starting) return this.$strings.MessageLoading
      return onPhone ? this.$strings.ButtonPlay : this.$strings.ButtonStream
    }
  }
}
</script>
