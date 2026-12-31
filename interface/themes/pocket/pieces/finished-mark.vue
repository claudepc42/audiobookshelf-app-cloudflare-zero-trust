<template>
  <span class="pk-mark" :class="`pk-mark-${facts.place}`">CLEAR!</span>
</template>

<script>
export default { props: ['facts', 'act', 'options'] }
</script>
