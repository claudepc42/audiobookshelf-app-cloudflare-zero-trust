<template>
  <span class="p2-mark">{{ facts.finished }}/{{ facts.total }}</span>
</template>

<script>
export default { props: ['facts', 'act', 'options'] }
</script>
