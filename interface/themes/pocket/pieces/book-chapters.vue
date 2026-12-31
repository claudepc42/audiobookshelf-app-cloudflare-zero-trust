<template>
  <section v-if="facts.chapters.length">
    <h2 class="pk-h">Chapters x{{ facts.chapters.length }}</h2>
    <ol class="pk-levels">
      <li v-for="(one, i) in shown" :key="one.id" :data-entry="one.id">
        <button type="button" @click="act.play(one.id)"><i>{{ i + 1 }}</i><b>{{ one.title }}</b><small>{{ clock(one.seconds) }}</small></button>
      </li>
    </ol>
    <button v-if="facts.chapters.length > FEW" type="button" class="pk-more" @click="all = !all">{{ all ? 'Fewer' : `All ${facts.chapters.length}` }}</button>
  </section>
</template>

<script>
import { clock } from '../words'

const FEW = 6

export default {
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
