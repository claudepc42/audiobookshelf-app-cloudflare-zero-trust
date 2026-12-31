<template>
  <modals-modal :value="facts.open" :width="500" @input="act.close">
    <template #outer>
      <div class="absolute top-0 left-0 p-5 w-2/3 overflow-hidden">
        <p class="text-3xl text-white truncate">Reported Problems</p>
      </div>
    </template>
    <div class="p-4 w-full text-sm rounded-lg bg-bg shadow-lg border border-black-300" style="min-height: 200px; max-height: 80vh; overflow-y: auto">
      <p v-if="facts.loading" class="text-center text-fg-muted py-4">Loading…</p>
      <p v-else-if="!facts.reports.length" class="text-center text-fg-muted py-4">No open reports.</p>
      <div v-for="report in facts.reports" :key="report.id" class="flex items-start justify-between gap-3 py-3 border-b border-white border-opacity-5 last:border-none">
        <div class="min-w-0">
          <nuxt-link :to="report.path" class="underline truncate block" @click.native="act.close">{{ report.book }}</nuxt-link>
          <p class="text-xs text-fg-muted">{{ WHY[report.reason] || WHY.other }} · {{ report.by || '?' }}{{ report.when ? ' · ' + dateOf(report.when) : '' }}</p>
          <p v-if="report.note" class="text-xs mt-1">{{ report.note }}</p>
        </div>
        <ui-btn small color="bg" :loading="report.busy" @click="act.resolve(report.id)">Resolve</ui-btn>
      </div>
    </div>
  </modals-modal>
</template>

<script>
const WHY = { missing: 'Missing or incomplete content', quality: 'Bad audio quality', play: 'Will not play', wrong: 'Wrong book, cover or metadata', chapters: 'Chapters are wrong', other: 'Something else' }

export default {
  props: {
    facts: { type: Object, required: true },
    act: { type: Object, required: true }
  },
  data: () => ({ WHY }),
  methods: {
    dateOf(time) {
      try {
        return new Date(time).toLocaleDateString(this.$languageCodes?.current)
      } catch (error) {
        return ''
      }
    }
  }
}
</script>
