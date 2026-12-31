<template>
  <!-- The only place where these days can be changed. A tap opens the phone's own calendar -->
  <dl v-if="facts.started || facts.finished" class="p2-table">
    <template v-if="facts.started">
      <dt>Started</dt>
      <dd><px-native v-if="facts.canChangeStarted" name="Started" :value="toDay(facts.started)" :text="day(facts.started)" :max="today" @pick="change('changeStarted', $event)" /><template v-else>{{ day(facts.started) }}</template><small v-if="facts.savingStarted">Saving...</small></dd>
    </template>
    <template v-if="facts.finished">
      <dt>{{ $strings.LabelFinished }}</dt>
      <dd><px-native :name="$strings.LabelFinished" :value="toDay(facts.finished)" :text="day(facts.finished)" :max="today" @pick="change('changeFinished', $event)" /><small v-if="facts.savingFinished">Saving...</small></dd>
    </template>
  </dl>
</template>

<script>
import { fromDay, toDay } from '@/interface/kit/days'
import PxNative from '../ui/Native.vue'
import { day } from '../words'

export default {
  components: { PxNative },
  props: ['facts', 'act', 'options'],
  data: () => ({ today: toDay(Date.now()) }),
  methods: {
    day,
    toDay,
    change(action, picked) {
      const time = fromDay(picked)
      if (time) this.act[action](time)
    }
  }
}
</script>
