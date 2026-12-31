<template>
  <ul class="pk-episodes"><px-episode :one="facts" @do="act[$event]()" /></ul>
</template>

<script>
import PxEpisode from '../ui/Episode.vue'

export default { components: { PxEpisode }, props: ['facts', 'act', 'options'] }
</script>
