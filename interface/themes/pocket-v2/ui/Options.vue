<template>
  <!-- A screen of options: what they are about on the left, the options themselves on the right, and below them what the one means
       that you have touched. slim: that takes no more room than its words -->
  <div class="p2-opt" :class="{ 'p2-opt-alone': !groups.length, 'p2-opt-slim': slim, 'p2-opt-topped': $slots.top }">
    <slot name="top" />
    <nav v-if="groups.length" class="p2-opt-rail">
      <button v-for="group in groups" :key="group.id" type="button" :class="{ on: group.id === now }" :aria-label="group.name" :aria-current="group.id === now ? 'true' : null" @click="$emit('go', group.id)"><px-icon :n="group.icon" :s="26" /></button>
      <slot name="rail" />
    </nav>
    <div ref="list" class="p2-opt-list p2-scroll">
      <h2 v-if="title">{{ title }}</h2>
      <slot />
    </div>
    <p class="p2-opt-says" aria-live="polite"><slot name="says" /></p>
  </div>
</template>

<script>
import PxIcon from './Icon.vue'

export default {
  name: 'PxOptions',
  components: { PxIcon },
  // groups: [{ id, name, icon }], nothing when there is only one. now: the one that is shown
  props: { groups: { type: Array, default: () => [] }, now: { type: String, default: '' }, slim: Boolean },
  computed: {
    title() {
      return this.groups.find(({ id }) => id === this.now)?.name || ''
    }
  },
  watch: {
    now() {
      this.$nextTick(() => this.$refs.list?.scrollTo(0, 0))
    }
  }
}
</script>
