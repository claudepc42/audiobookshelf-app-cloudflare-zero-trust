<template>
  <!-- A list to pick from, with the little hand of a game in front of what is chosen -->
  <ul class="pk-picks">
    <li v-for="one in options" :key="one.id" :data-entry="one.id">
      <button type="button" class="pk-pick" :class="{ on: one.chosen }" :aria-pressed="String(!!one.chosen)" @click="$emit('pick', one.id)">
        <span class="pk-pick-name">{{ one.name }}</span>
        <small v-if="one.more">...</small>
        <small v-if="one.note">{{ one.note }}</small>
      </button>
    </li>
  </ul>
</template>

<script>
export default {
  name: 'PxPick',
  // Each { id, name, chosen, note, more }
  props: { options: { type: Array, required: true } }
}
</script>
