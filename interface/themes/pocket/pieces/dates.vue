<template>
  <dl v-if="facts.started || facts.finished" class="pk-table">
    <template v-if="facts.started">
      <dt>Started</dt>
      <dd><input v-if="facts.canChangeStarted" class="pk-field" type="date" aria-label="Started on" :value="toDay(facts.started)" @change="change('changeStarted', $event)" /><template v-else>{{ day(facts.started) }}</template><small v-if="facts.savingStarted">Saving...</small></dd>
    </template>
    <template v-if="facts.finished">
      <dt>Finished</dt>
      <dd><input class="pk-field" type="date" aria-label="Finished on" :value="toDay(facts.finished)" @change="change('changeFinished', $event)" /><small v-if="facts.savingFinished">Saving...</small></dd>
    </template>
  </dl>
</template>

<script>
import { fromDay, toDay } from '@/interface/kit/days'
import { day } from '../words'

export default {
  props: ['facts', 'act', 'options'],
  methods: {
    day,
    toDay,
    change(which, event) {
      const time = fromDay(event.target.value)
      if (time) this.act[which](time)
    }
  }
}
</script>
