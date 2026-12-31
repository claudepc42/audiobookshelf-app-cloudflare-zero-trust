<template>
  <ul class="pk-rows"><px-entry :one="facts" @open="act.open()" @play="act.play()" @more="act.more()" /></ul>
</template>

<script>
import PxEntry from '../ui/Entry.vue'

export default { components: { PxEntry }, props: ['facts', 'act', 'options'] }
</script>
