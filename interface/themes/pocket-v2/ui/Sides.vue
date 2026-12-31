<template>
  <!-- Two, three or four choices side by side in one frame. The chosen one is dark -->
  <span class="p2-sides" role="group" :aria-label="name">
    <button v-for="one in choices" :key="one.id" type="button" :class="{ on: one.id === value }" :aria-pressed="String(one.id === value)" @click="$emit('pick', one.id)">{{ one.name }}</button>
  </span>
</template>

<script>
export default {
  name: 'PxSides',
  // choices: [{ id, name }]
  props: { name: { type: String, default: '' }, choices: { type: Array, required: true }, value: { type: [String, Number, Boolean], default: null } }
}
</script>
