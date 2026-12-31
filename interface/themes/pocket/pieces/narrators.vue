<template>
  <div class="pk-list">
    <div class="pk-tools">
      <input class="pk-field" type="search" :value="facts.query" placeholder="Find a voice" aria-label="Search" @input="act.search($event.target.value)" />
      <button type="button" class="pk-cmd" @click="act.sort(facts.order === 'name' ? 'books' : 'name')">{{ facts.order === 'name' ? 'A to Z' : 'Most books' }}</button>
    </div>
    <ul class="pk-rows">
      <px-line v-for="one in facts.narrators" :id="one.id" :key="one.id" :covers="one.covers" none="mic" :title="one.name" :sub="count(one.books, 'book')" :badge="`x${one.books}`" @open="act.open(one.id)" />
    </ul>
    <px-end :loading="facts.loading" :none="facts.narrators.length ? '' : facts.query ? 'Nobody with that name' : 'No narrators yet'" />
  </div>
</template>

<script>
import PxEnd from '../ui/End.vue'
import PxLine from '../ui/Line.vue'
import { count } from '../words'

export default { components: { PxEnd, PxLine }, props: ['facts', 'act', 'options'], methods: { count } }
</script>
