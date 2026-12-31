<template>
  <div class="p2-list">
    <!-- Two next to each other, each an open box with covers looking out -->
    <ul class="p2-boxes">
      <li v-for="one in facts.entries" :key="one.id" :data-entry="one.id">
        <button type="button" @click="act.open(one.id)">
          <px-cover v-for="(cover, i) in one.covers.length ? one.covers.slice(0, 3) : ['']" :key="i" :src="cover" none="bookmark" />
          <span class="p2-boxes-front"><b>{{ one.name }}</b><small>{{ count(one.books, 'book') }}</small></span>
        </button>
      </li>
    </ul>
    <px-end :more="facts.entries.length < facts.total" :loading="facts.loading" :none="facts.entries.length ? '' : facts.offline ? 'No connection' : 'No collections yet'" @more="act.more()" />
  </div>
</template>

<script>
import PxCover from '../ui/Cover.vue'
import PxEnd from '../ui/End.vue'
import { count } from '../words'

export default { components: { PxCover, PxEnd }, props: ['facts', 'act', 'options'], methods: { count } }
</script>
