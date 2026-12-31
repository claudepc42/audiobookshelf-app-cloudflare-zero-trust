<template>
  <!-- One cartridge, pulled out of the case. Play pushes it into the slot. Below it everything that is on it -->
  <div class="p2-page p2-item">
    <p v-if="facts.loading" class="p2-note p2-note-big">{{ $strings.MessageLoading }}</p>
    <p v-else-if="facts.failed" class="p2-note p2-note-big">This one is gone</p>
    <template v-else>
      <div class="p2-pulled" :class="{ 'p2-pulled-in': inserted }">
        <div class="p2-big-cart">
          <p>{{ facts.kind === 'podcast' ? 'PODCAST' : facts.tracks.length ? 'AUDIOBOOK' : 'E-BOOK' }}</p>
          <px-cover :src="facts.cover" :none="facts.kind === 'podcast' ? 'mic' : 'headphone'" big />
          <i />
        </div>
        <div class="p2-slot-in" />
      </div>
      <header class="p2-headline">
        <h1>{{ facts.title }}</h1>
        <button v-if="facts.canPlay" type="button" class="p2-ib" :aria-label="$strings.ButtonPlay" @click="play"><px-icon n="solid" :s="28" /></button>
        <button type="button" class="p2-ib" :aria-label="$strings.LabelMore" @click="more = { title: facts.title, name: $strings.ButtonDeleteLocalItem, do: act.remove }"><px-icon n="dots" /></button>
      </header>
      <p v-if="facts.folder" class="p2-sub-line">{{ $strings.LabelFolder }}: {{ facts.folder }}</p>
      <p class="p2-sub-line">{{ facts.server ? `Linked to item on server ${facts.server}` : $strings.MessageMediaNotLinkedToServer }}</p>

      <section v-if="facts.tracks.length">
        <h2 class="p2-files-head"><b>{{ $strings.HeaderAudioTracks }} ({{ facts.tracks.length }})</b><small>{{ total(facts.tracks) }}</small></h2>
        <px-tracks :tracks="facts.tracks" :can-change="facts.canChange" @move="(one, place) => act.moveTrack(one.id, place)" @more="more = { title: $event.name, name: $strings.ButtonDeleteLocalFile, do: () => act.removeTrack($event.id) }" />
      </section>

      <section v-if="facts.episodes.length">
        <h2 class="p2-files-head"><b>{{ $strings.HeaderEpisodes }} ({{ facts.episodes.length }})</b><small>{{ total(facts.episodes) }}</small></h2>
        <ol class="p2-tracks">
          <li v-for="one in facts.episodes" :key="one.id" :data-entry="one.id" class="p2-track">
            <i>{{ one.number }}</i><span><b>{{ one.name }}</b><small>{{ $elapsedPretty(one.seconds) }}, {{ one.type }}</small></span>
            <button type="button" class="p2-ib" :aria-label="`Play ${one.name}`" @click="act.playEpisode(one.id)"><px-icon n="solid" /></button>
            <button type="button" class="p2-ib" :aria-label="`More about ${one.name}`" @click="more = { title: one.name, name: $strings.ButtonDeleteLocalEpisode, do: () => act.removeEpisode(one.id) }"><px-icon n="dots" /></button>
          </li>
        </ol>
      </section>

      <section v-if="others.length">
        <h2 class="p2-files-head"><b>Other Files</b><small>{{ total(others) }}</small></h2>
        <ul class="p2-tracks">
          <li v-for="one in others" :key="one.id" :data-entry="one.id" class="p2-track"><span class="p2-thumb"><px-cover :src="one.picture" none="file" /></span><span><b>{{ one.name }}</b><small>{{ one.type }}, {{ $bytesPretty(one.size) }}</small></span></li>
        </ul>
      </section>

      <p class="p2-sub-line p2-sub-last">{{ $strings.LabelTotalSize }}: {{ $bytesPretty(facts.size) }}</p>
      <div v-if="facts.moved" class="p2-stay"><px-button wide :word="$strings.ButtonSaveOrder" @click="act.saveOrder()" /></div>
    </template>
    <px-window own :open="!!more" :title="more ? more.title : ''" @close="more = null"><px-pick v-if="more" :options="[{ id: 'go', name: more.name, icon: 'trash' }]" @pick="go" /></px-window>
  </div>
</template>

<script>
import PxButton from '../ui/Button.vue'
import PxCover from '../ui/Cover.vue'
import PxIcon from '../ui/Icon.vue'
import PxPick from '../ui/Pick.vue'
import PxTracks from '../ui/Tracks.vue'
import PxWindow from '../ui/Window.vue'

export default {
  components: { PxButton, PxCover, PxIcon, PxPick, PxTracks, PxWindow },
  props: ['facts', 'act', 'options'],
  // inserted: the cartridge is in the slot. more: what the three dots were pressed for: { title, name, do }
  data: () => ({ inserted: false, more: null }),
  computed: {
    others() {
      const { ebook, others } = this.facts
      return [...(ebook ? [{ ...ebook, id: 'ebook', picture: '' }] : []), ...others]
    }
  },
  methods: {
    total(files) {
      return `${this.$strings.LabelTotalSize}: ${this.$bytesPretty(files.reduce((sum, { size }) => sum + size, 0))}`
    },
    go() {
      const { do: run } = this.more
      this.more = null
      run()
    },
    play() {
      this.inserted = true
      setTimeout(() => (this.inserted = false), 1600)
      this.act.play()
    }
  }
}
</script>
