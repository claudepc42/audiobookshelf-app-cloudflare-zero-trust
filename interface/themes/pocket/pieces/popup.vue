<template>
  <!-- Around every pop-up the app still draws itself -->
  <div v-show="facts.open" class="pk-over pk-over-app" @click.self="act.close()">
    <section class="pk-win pk-app" :class="{ 'pk-win-full': facts.full, 'pk-busy': facts.busy }" role="dialog">
      <header class="pk-win-head">
        <b>{{ facts.busy ? 'Saving...' : '' }}</b>
        <button type="button" class="pk-ib" aria-label="Close" @click="act.close()"><px-icon n="close" /></button>
      </header>
      <slot name="outer" />
      <div class="pk-win-body"><slot /></div>
    </section>
  </div>
</template>

<script>
import PxIcon from '../ui/Icon.vue'
import { isWindow } from '../ui/windows'

export default {
  components: { PxIcon },
  mixins: [isWindow],
  props: ['facts', 'act', 'options'],
  computed: {
    isOpen() {
      return this.facts.open
    }
  },
  methods: {
    shut() {
      this.act.close()
    }
  }
}
</script>
