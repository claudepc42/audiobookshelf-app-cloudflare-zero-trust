<template>
  <button type="button" class="pk-led pk-led-down" @click="act.open()"><px-icon n="download" :s="16" />{{ Math.round(facts.percent) }}% &nbsp;{{ facts.filesLeft }} left</button>
</template>

<script>
import PxIcon from '../ui/Icon.vue'

export default { components: { PxIcon }, props: ['facts', 'act', 'options'] }
</script>
