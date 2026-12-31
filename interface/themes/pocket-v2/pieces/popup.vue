<template>
  <!-- Around every pop-up the app still draws itself -->
  <div v-show="facts.open" class="p2-over p2-over-app" @click.self="act.close()">
    <section class="p2-win p2-app" :class="{ 'p2-win-full': facts.full, 'p2-busy': facts.busy }" role="dialog">
      <header class="p2-win-head">
        <b>{{ facts.busy ? 'Saving...' : '' }}</b>
        <button type="button" class="p2-ib" aria-label="Close" @click="act.close()"><px-icon n="close" /></button>
      </header>
      <slot name="outer" />
      <div class="p2-win-body"><slot /></div>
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
