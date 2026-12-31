<template>
  <div class="w-full px-4 py-4">
    <div class="flex items-center mb-3">
      <h1 class="text-2xl flex-grow">{{ $strings.HeaderServerRanking }}</h1>
      <div v-if="facts.people.length" class="flex gap-1">
        <button v-for="opt in periods" :key="opt.value" type="button" class="px-2.5 py-1 rounded-lg text-xs" :style="periodStyle(opt.value)" @click="act.setPeriod(opt.value)">{{ opt.text }}</button>
      </div>
    </div>

    <!-- Non-admin, not yet sharing: explain + offer the opt-in. NH source:
         fsJoin/fsWaiting copy (enhancements.js:9556-9559). -->
    <div v-if="!facts.sharing" class="text-sm text-fg-muted py-4">
      <p class="mb-2">{{ $strings.MessageShareStatsPrompt }}</p>
      <ui-btn small color="primary" :loading="facts.joining" @click="act.share">{{ $strings.ButtonShareListeningStats }}</ui-btn>
    </div>
    <div v-else-if="!facts.admin && !facts.people.length && !facts.loading" class="text-sm text-fg-muted py-4">
      <p>{{ $strings.MessageWaitingForOthers }}</p>
      <button type="button" class="text-xs underline mt-2" @click="act.stop">{{ $strings.ButtonStopSharing }}</button>
    </div>

    <div v-if="facts.loading" class="text-sm text-fg-muted py-4">{{ $strings.MessageLoading }}</div>

    <template v-else-if="facts.people.length">
      <div class="flex flex-wrap gap-3 mb-4">
        <div class="px-4 py-2 rounded-lg bg-primary text-center">
          <p class="text-lg font-bold">{{ textOf(facts.total) }}</p>
          <p class="text-xs text-fg-muted">{{ $strings.LabelTotal }}</p>
        </div>
        <div class="px-4 py-2 rounded-lg bg-primary text-center">
          <p class="text-lg font-bold">{{ facts.active }}</p>
          <p class="text-xs text-fg-muted">{{ $strings.LabelActiveListeners }}</p>
        </div>
        <div class="px-4 py-2 rounded-lg bg-primary text-center">
          <p class="text-lg font-bold">{{ textOf(facts.average) }}</p>
          <p class="text-xs text-fg-muted">{{ $strings.LabelAverage }}</p>
        </div>
      </div>

      <div v-for="(person, i) in facts.people" :key="person.id" class="flex items-center py-2 border-b border-white border-opacity-5 last:border-none">
        <p class="text-sm text-fg-muted w-8 min-w-8">#{{ i + 1 }}</p>
        <img v-if="person.photo" :src="person.photo" alt="" class="w-8 h-8 rounded-full object-cover mr-3" />
        <div v-else class="w-8 h-8 rounded-full bg-bg-hover flex items-center justify-center mr-3 text-sm">{{ (person.name || '?').charAt(0).toUpperCase() }}</div>
        <p class="text-sm flex-grow truncate">{{ person.name }}</p>
        <p class="text-sm font-bold">{{ textOf(person.seconds) }}</p>
      </div>

      <button v-if="!facts.admin && facts.sharing" type="button" class="text-xs underline mt-3 text-fg-muted" @click="act.stop">{{ $strings.ButtonStopSharing }}</button>
    </template>
  </div>
</template>

<script>
// NH source: nhStatsScoreboard() (enhancements.js:9438-9636) — condensed to a
// plain ranked list rather than NH's podium-plus-tile-grid layout
export default {
  props: {
    facts: { type: Object, required: true },
    act: { type: Object, required: true }
  },
  computed: {
    periods() {
      return [
        { value: 'week', text: this.$strings.LabelWeek },
        { value: 'month', text: this.$strings.LabelMonth },
        { value: 'year', text: this.$strings.LabelYear },
        { value: 'all', text: this.$strings.LabelAll }
      ]
    }
  },
  methods: {
    periodStyle(value) {
      const on = this.facts.period === value
      return { color: on ? '#e0c27a' : '#9a9085', background: on ? 'rgba(224,194,122,0.12)' : 'transparent', border: on ? '1px solid #e0c27a' : '1px solid rgba(255,255,255,0.10)' }
    },
    // NH source: nhSbFmt (enhancements.js:8064-8073), values ported exactly.
    textOf(seconds) {
      const minutes = Math.round(Math.max(0, seconds || 0) / 60)
      const d = Math.floor(minutes / 1440)
      const h = Math.floor((minutes % 1440) / 60)
      if (d > 0) return `${d}d ${h}h`
      return h > 0 ? `${h}h ${minutes % 60}m` : `${minutes}m`
    }
  }
}
</script>
