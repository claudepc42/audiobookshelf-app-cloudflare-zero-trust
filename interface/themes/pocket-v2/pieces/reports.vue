<template>
  <li>
    <button type="button" @click="act.open()"><px-icon n="flag" /><span>Reported problems</span><px-icon n="chevron-right" :s="26" /></button>
  </li>
</template>

<script>
import PxIcon from '../ui/Icon.vue'

export default { components: { PxIcon }, props: ['facts', 'act', 'options'] }
</script>
