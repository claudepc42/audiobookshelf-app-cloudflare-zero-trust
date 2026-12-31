<template>
  <!-- The page of a collection or a playlist -->
  <div class="p2-page">
    <div class="p2-head">
      <div class="p2-head-top">
        <span class="p2-four"><px-cover v-for="(cover, i) in four" :key="i" :src="cover" :none="none" /></span>
        <div>
          <h1>{{ facts.name }}</h1>
          <p>{{ count(facts.entries.length, 'entry', 'entries') }}{{ facts.seconds ? `, ${span(facts.seconds)}` : '' }}</p>
          <p v-if="facts.busy">Saving...</p>
        </div>
      </div>
      <button v-if="facts.description" type="button" class="p2-story" :class="{ 'p2-story-all': all }" @click="all = !all">{{ facts.description }}</button>
      <div v-if="facts.canPlay" class="p2-btns"><px-button wide :icon="facts.playing ? 'pause-solid' : 'solid'" :word="facts.playing ? $strings.ButtonPause : facts.starting ? $strings.MessageLoading : 'Play the next one'" @click="act.play()" /></div>
    </div>
    <ul class="p2-rows"><px-entry v-for="(one, i) in facts.entries" :key="one.id" :one="one" :number="String(i + 1)" @open="act.open(one.id)" @play="act.playOne(one.id)" @more="act.more(one.id)" /></ul>
    <p v-if="!facts.entries.length" class="p2-note p2-note-big">Nothing in it yet</p>
  </div>
</template>

<script>
import { count, span } from '../words'
import PxButton from './Button.vue'
import PxCover from './Cover.vue'
import PxEntry from './Entry.vue'

export default {
  name: 'PxShelf',
  components: { PxButton, PxCover, PxEntry },
  props: { facts: { type: Object, required: true }, act: { type: Object, required: true }, none: { type: String, default: 'bookmark' } },
  data: () => ({ all: false }),
  computed: {
    four() {
      const { covers } = this.facts
      return covers.length ? covers.slice(0, covers.length < 4 ? 1 : 4) : ['']
    }
  },
  methods: { count, span }
}
</script>
