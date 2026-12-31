<template>
  <button type="button" class="pk-cmd" @click="act.open()">Reported problems</button>
</template>

<script>
export default { props: ['facts', 'act', 'options'] }
</script>
