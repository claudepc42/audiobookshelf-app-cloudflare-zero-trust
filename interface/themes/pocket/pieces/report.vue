<template>
  <button type="button" class="pk-more" @click="act.open()"><px-icon n="flag" :s="20" />Report a problem</button>
</template>

<script>
import PxIcon from '../ui/Icon.vue'

export default { components: { PxIcon }, props: ['facts', 'act', 'options'] }
</script>
