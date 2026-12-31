<template>
  <px-cover class="p2-cover-own" :src="facts.cover" />
</template>

<script>
import PxCover from '../ui/Cover.vue'

export default { components: { PxCover }, props: ['facts', 'act', 'options'] }
</script>
