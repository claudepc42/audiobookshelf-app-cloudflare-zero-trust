<template>
  <div class="p2-list">
    <ul class="p2-rows">
      <px-line v-for="one in facts.entries" :key="one.id" v-bind="line(one)" @open="act.open(one.id)" />
    </ul>
    <px-end :more="facts.entries.length < facts.total" :loading="facts.loading" :none="facts.entries.length ? '' : facts.offline ? 'No connection' : 'No playlists yet'" @more="act.more()" />
  </div>
</template>

<script>
import PxEnd from '../ui/End.vue'
import PxLine from '../ui/Line.vue'
import { count } from '../words'

export default {
  components: { PxEnd, PxLine },
  props: ['facts', 'act', 'options'],
  methods: {
    line: (one) => ({ id: one.id, covers: one.covers, none: 'music', title: one.name, sub: count(one.entries, 'entry', 'entries'), badge: `x${one.entries}` })
  }
}
</script>
