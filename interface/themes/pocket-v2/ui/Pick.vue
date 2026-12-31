<template>
  <!-- A list to pick from, with the little hand of a game in front of what is chosen -->
  <ul class="p2-picks">
    <li v-for="one in options" :key="one.id" :data-entry="one.id">
      <button type="button" class="p2-pick" :class="{ on: one.chosen }" :style="one.depth ? { paddingLeft: `${22 + one.depth * 18}px` } : null" :aria-pressed="String(!!one.chosen)" @click="$emit('pick', one.id)">
        <span class="p2-pick-name">{{ one.name }}</span>
        <px-icon v-if="one.more" n="chevron-right" :s="24" />
        <small v-if="one.note">{{ one.note }}</small>
        <px-icon v-if="one.icon" :n="one.icon" :s="22" />
      </button>
    </li>
  </ul>
</template>

<script>
import PxIcon from './Icon.vue'

export default {
  name: 'PxPick',
  components: { PxIcon },
  // Each { id, name, chosen, note, icon, more, depth }
  props: { options: { type: Array, required: true } }
}
</script>
