<template>
  <button type="button" class="pk-sheet-cover" :aria-label="`Enlarge the cover of ${facts.title}`" @click="act.enlarge()"><px-cover :src="facts.cover" big /><em v-if="facts.finished">CLEAR!</em></button>
</template>

<script>
import PxCover from '../ui/Cover.vue'

export default { components: { PxCover }, props: ['facts', 'act', 'options'] }
</script>
