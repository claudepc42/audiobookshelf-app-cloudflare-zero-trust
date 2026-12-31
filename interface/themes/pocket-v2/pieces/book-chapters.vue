<template>
  <section v-if="facts.chapters.length">
    <h2 class="p2-h">Chapters x{{ facts.chapters.length }}</h2>
    <ol class="p2-levels">
      <li v-for="(one, i) in shown" :key="one.id" :data-entry="one.id">
        <button type="button" @click="act.play(one.id)"><i>{{ i + 1 }}</i><b>{{ one.title }}</b><small>{{ clock(one.seconds) }}</small></button>
      </li>
    </ol>
    <px-more v-if="facts.chapters.length > FEW" :word="all ? 'Fewer' : `All ${facts.chapters.length}`" :less="all" @click="all = !all" />
  </section>
</template>

<script>
import PxMore from '../ui/More.vue'
import { clock } from '../words'

const FEW = 6

export default {
  components: { PxMore },
  props: ['facts', 'act', 'options'],
  data: () => ({ FEW, all: false }),
  computed: {
    shown() {
      return this.all ? this.facts.chapters : this.facts.chapters.slice(0, FEW)
    }
  },
  methods: { clock }
}
</script>
