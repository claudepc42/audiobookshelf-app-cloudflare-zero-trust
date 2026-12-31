<template>
  <span class="pk-mark pk-mark-icon"><px-icon n="bookmark" /></span>
</template>

<script>
import PxIcon from '../ui/Icon.vue'

export default { components: { PxIcon }, props: ['facts', 'act', 'options'] }
</script>
