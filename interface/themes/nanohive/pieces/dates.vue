<template>
  <div id="nh-bd-dates">
    <div v-if="facts.started" class="nh-bd-dt">
      <span class="nh-bd-dt-l">Started</span>
      <span v-if="!facts.canChangeStarted" class="nh-bd-dt-v">{{ $formatDate(facts.started) }}</span>
      <span v-else class="nh-date-wrap">
        <input type="date" class="nh-bd-dt-inp" :class="{ 'nh-bd-dt-saving': facts.savingStarted }" :value="toDay(facts.started)" @change="act.changeStarted(fromDay($event.target.value))" />
        <span class="nh-date-ico" />
      </span>
    </div>
    <div v-if="facts.finished" class="nh-bd-dt">
      <span class="nh-bd-dt-l">Finished</span>
      <span class="nh-date-wrap">
        <input type="date" class="nh-bd-dt-inp" :class="{ 'nh-bd-dt-saving': facts.savingFinished }" :value="toDay(facts.finished)" @change="act.changeFinished(fromDay($event.target.value))" />
        <span class="nh-date-ico" />
      </span>
    </div>
  </div>
</template>

<script>
import { fromDay, toDay } from '@/interface/kit/days'

// NH source: nhBdDates() (book-details.js:636-729)
export default {
  props: {
    facts: { type: Object, required: true },
    act: { type: Object, required: true }
  },
  methods: { fromDay, toDay }
}
</script>
