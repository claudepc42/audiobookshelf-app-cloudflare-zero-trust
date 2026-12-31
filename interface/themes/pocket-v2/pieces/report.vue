<template>
  <div class="p2-words p2-words-alone p2-report"><px-word icon="flag" word="Report a problem" @click="act.open()" /></div>
</template>

<script>
import PxWord from '../ui/Word.vue'

export default { components: { PxWord }, props: ['facts', 'act', 'options'] }
</script>
