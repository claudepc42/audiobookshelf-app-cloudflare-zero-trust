<template>
  <span class="p2-mark" :class="`p2-mark-${facts.place}`">CLEAR!</span>
</template>

<script>
export default { props: ['facts', 'act', 'options'] }
</script>
