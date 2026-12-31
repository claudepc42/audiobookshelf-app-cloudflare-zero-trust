<template>
  <px-window :open="facts.open" title="Reported problems" @close="act.close()">
    <p v-if="facts.loading" class="pk-note pk-note-big">Loading...</p>
    <p v-else-if="!facts.reports.length" class="pk-note pk-note-big">Nothing is broken</p>
    <ul v-else class="pk-picks">
      <li v-for="one in facts.reports" :key="one.id" :data-entry="one.id" class="pk-line">
        <button type="button" class="pk-pick pk-pick-two" @click="act.openBook(one.id)"><span class="pk-pick-name">{{ one.book }}</span><em>{{ REASONS[one.reason] || one.reason }}{{ one.by ? `, ${one.by}` : '' }}{{ one.when ? `, ${day(one.when)}` : '' }}<br v-if="one.note" />{{ one.note }}</em></button>
        <button v-if="!one.busy" type="button" class="pk-cmd" @click="act.resolve(one.id)">Fixed</button>
      </li>
    </ul>
  </px-window>
</template>

<script>
import { REASONS } from '../ui/reasons'
import PxWindow from '../ui/Window.vue'
import { day } from '../words'

export default { components: { PxWindow }, props: ['facts', 'act', 'options'], data: () => ({ REASONS }), methods: { day } }
</script>
