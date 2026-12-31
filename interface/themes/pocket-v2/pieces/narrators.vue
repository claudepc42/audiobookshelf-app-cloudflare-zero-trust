<template>
  <div class="p2-list">
    <div class="p2-tools">
      <input class="p2-field" type="search" :value="facts.query" placeholder="Filter narrators…" aria-label="Filter narrators" @input="act.search($event.target.value)" />
      <px-word :word="facts.order === 'name' ? 'Name' : 'Most books'" :all="['Name', 'Most books']" @click="act.sort(facts.order === 'name' ? 'books' : 'name')" />
    </div>
    <ui-near-rows v-slot="{ item: one }" :items="facts.narrators" uneven tag="ul" class="p2-rows">
      <px-line :id="one.id" :key="one.id" :covers="one.covers" none="mic" :title="one.name" :sub="count(one.books, 'book')" :badge="`x${one.books}`" @open="act.open(one.id)" />
    </ui-near-rows>
    <px-end :loading="facts.loading" :none="facts.narrators.length ? '' : facts.query ? 'Nobody with that name' : 'No narrators yet'" />
  </div>
</template>

<script>
import PxEnd from '../ui/End.vue'
import PxLine from '../ui/Line.vue'
import PxWord from '../ui/Word.vue'
import { count } from '../words'

export default { components: { PxEnd, PxLine, PxWord }, props: ['facts', 'act', 'options'], methods: { count } }
</script>
