<template>
  <px-window :open="facts.open" :title="$strings.ButtonHistory" @close="act.close()">
    <ul class="p2-picks">
      <template v-for="(event, i) in facts.events">
        <li v-if="!i || facts.events[i - 1].day !== event.day" :key="`day ${event.id}`" class="p2-day">{{ event.day }}</li>
        <li :key="event.id" :data-entry="event.id">
          <button type="button" class="p2-pick p2-pick-two" @click="act.go(event.id)">
            <span class="p2-pick-name">{{ event.what }}{{ event.times > 1 ? ` x${event.times}` : '' }}{{ event.saved === false ? ' (not saved)' : '' }}</span><small>{{ clock(event.position) }}</small>
            <em>{{ time(event.when) }}<template v-if="event.listened">, you listened {{ span(event.listened) }} from {{ clock(event.since) }}</template></em>
          </button>
        </li>
      </template>
    </ul>
    <p v-if="!facts.events.length" class="p2-note">Nothing yet</p>
  </px-window>
</template>

<script>
import PxWindow from '../ui/Window.vue'
import { clock, span } from '../words'

export default {
  components: { PxWindow },
  props: ['facts', 'act', 'options'],
  methods: { clock, span, time: (when) => new Date(when).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) }
}
</script>
