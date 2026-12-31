<template>
  <px-window :open="facts.open" title="Reported problems" @close="act.close()">
    <p v-if="facts.loading" class="p2-note p2-note-big">{{ $strings.MessageLoading }}</p>
    <p v-else-if="!facts.reports.length" class="p2-note p2-note-big">Nothing is broken</p>
    <ul v-else class="p2-broken">
      <li v-for="one in facts.reports" :key="one.id" :data-entry="one.id">
        <p><button type="button" class="p2-link" @click="act.openBook(one.id)">{{ one.book }}</button><small>{{ REASONS[one.reason] || one.reason }}{{ one.by ? `, ${one.by}` : '' }}{{ one.when ? `, ${day(one.when)}` : '' }}<br v-if="one.note" />{{ one.note }}</small></p>
        <px-button small line icon="check" word="Fixed" :disabled="one.busy" @click="act.resolve(one.id)" />
      </li>
    </ul>
  </px-window>
</template>

<script>
import PxButton from '../ui/Button.vue'
import { REASONS } from '../ui/reasons'
import PxWindow from '../ui/Window.vue'
import { day } from '../words'

export default { components: { PxButton, PxWindow }, props: ['facts', 'act', 'options'], data: () => ({ REASONS }), methods: { day } }
</script>
