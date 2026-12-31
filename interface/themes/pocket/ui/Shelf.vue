<template>
  <!-- The page of a collection or a playlist -->
  <div class="pk-page">
    <div class="pk-head">
      <div class="pk-head-top">
        <span class="pk-four"><px-cover v-for="(cover, i) in four" :key="i" :src="cover" :none="none" /></span>
        <div>
          <h1>{{ facts.name }}</h1>
          <p>{{ count(facts.entries.length, 'entry', 'entries') }}{{ facts.seconds ? `, ${span(facts.seconds)}` : '' }}</p>
          <p v-if="facts.busy">Saving...</p>
        </div>
      </div>
      <button v-if="facts.description" type="button" class="pk-story" :class="{ 'pk-story-all': all }" @click="all = !all">{{ facts.description }}</button>
      <div v-if="facts.canPlay" class="pk-cmds"><button type="button" class="pk-cmd on" @click="act.play()">{{ facts.playing ? 'Pause' : facts.starting ? 'Loading...' : 'Play the next one' }}</button></div>
    </div>
    <ul class="pk-rows"><px-entry v-for="(one, i) in facts.entries" :key="one.id" :one="one" :number="String(i + 1)" @open="act.open(one.id)" @play="act.playOne(one.id)" @more="act.more(one.id)" /></ul>
    <p v-if="!facts.entries.length" class="pk-note pk-note-big">Nothing in it yet</p>
  </div>
</template>

<script>
import { count, span } from '../words'
import PxCover from './Cover.vue'
import PxEntry from './Entry.vue'

export default {
  name: 'PxShelf',
  components: { PxCover, PxEntry },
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
