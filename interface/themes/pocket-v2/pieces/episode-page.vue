<template>
  <!-- Like the page of a book, and whoever goes along tells you what it is about -->
  <div class="p2-page">
    <header class="p2-sheet-ep">
      <button type="button" :aria-label="`Open ${facts.podcast}`" @click="act.openPodcast()"><px-cover :src="facts.cover" none="mic" big /></button>
      <div>
        <h1>{{ facts.title }}</h1>
        <p>{{ [day(facts.published), facts.seconds && span(facts.seconds)].filter(Boolean).join(', ') }}</p>
        <p><button type="button" class="p2-link" @click="act.openPodcast()">{{ facts.podcast }}</button></p>
      </div>
    </header>
    <div v-if="facts.finished || facts.percent > 0 || facts.busy" class="p2-how-far">
      <p v-if="facts.finished"><b>CLEAR!</b> {{ day(facts.finishedOn) }}</p>
      <template v-else-if="facts.percent > 0"><px-bar :pct="facts.percent" :n="24" /><p>{{ facts.percent }}%{{ facts.secondsLeft === null ? '' : `, ${span(facts.secondsLeft)} left` }}</p></template>
      <p v-if="facts.busy" class="p2-blink">Saving...</p>
    </div>
    <div class="p2-btns">
      <px-button wide :icon="facts.playing ? 'pause-solid' : 'solid'" :word="facts.playing ? $strings.ButtonPause : facts.starting ? $strings.MessageLoading : facts.onPhone ? $strings.ButtonPlay : $strings.ButtonStream" @click="act.play()" />
      <px-button v-if="facts.canDownload && facts.downloading" class="p2-btn-far" :word="`${facts.downloaded || 0}%`" disabled aria-label="Downloading" />
      <px-button v-else-if="facts.canDownload" icon="download" aria-label="Download" @click="act.download()" />
      <px-button icon="dots" aria-label="Options" @click="act.more()" />
    </div>
    <div v-if="facts.text.length" class="p2-tells">
      <px-sprite :rows="friend" :u="5" />
      <div class="p2-box p2-speech">
        <template v-for="one in facts.text">
          <br v-if="one.kind === 'line'" :key="one.id" />
          <button v-else-if="one.kind === 'moment'" :key="one.id" type="button" class="p2-moment" :data-entry="one.id" :aria-label="`Play from ${one.text}`" @click="from(one)">{{ one.text }}</button>
          <a v-else-if="one.kind === 'link'" :key="one.id" class="p2-link" :href="one.address" :data-entry="one.id" @click.prevent="act.follow(one.id)">{{ one.text }}</a>
          <span v-else :key="one.id">{{ one.text }}</span>
        </template>
      </div>
    </div>
  </div>
</template>

<script>
import { ask } from '@/interface/kit'
import PxBar from '../ui/Bar.vue'
import PxButton from '../ui/Button.vue'
import { company } from '../ui/company'
import PxCover from '../ui/Cover.vue'
import PxSprite from '../ui/Sprite.vue'
import { day, span } from '../words'
import { figureOf } from '../world/who'

export default {
  components: { PxBar, PxButton, PxCover, PxSprite },
  props: ['facts', 'act', 'options'],
  computed: { friend: () => figureOf(company.active).icon },
  methods: {
    day,
    span,
    // Nobody should lose their place because they touched a number in a text
    async from({ id, text }) {
      if (await ask({ title: this.$strings.HeaderConfirm, text: this.$getString('MessageConfirmPlaybackTime', [this.facts.title, text]) })) this.act.playFrom(id)
    }
  }
}
</script>
